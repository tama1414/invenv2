from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# =====================
# HELPER FUNCTIONS
# =====================

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=8),
        "type": "access"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def serialize_doc(doc) -> dict:
    if doc is None:
        return None
    result = {}
    for key, value in doc.items():
        if key == "_id":
            result["id"] = str(value)
        elif isinstance(value, ObjectId):
            result[key] = str(value)
        elif isinstance(value, datetime):
            result[key] = value.isoformat()
        else:
            result[key] = value
    return result

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Tidak terautentikasi")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Token tidak valid")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User tidak ditemukan")
        result = serialize_doc(user)
        result.pop("password_hash", None)
        return result
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token kadaluarsa")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token tidak valid")

async def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Hanya admin yang dapat mengakses")
    return current_user

async def require_staff(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user["role"] not in ["admin", "petugas"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    return current_user


# =====================
# MODELS
# =====================

class LoginRequest(BaseModel):
    email: str
    password: str

class UserCreate(BaseModel):
    nama: str
    email: str
    password: str
    role: str

class UserUpdate(BaseModel):
    nama: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = None

class BarangCreate(BaseModel):
    kode: str
    nama: str
    kategori: str
    stok: int
    satuan: str
    kondisi: str = "baik"
    keterangan: Optional[str] = None

class BarangUpdate(BaseModel):
    kode: Optional[str] = None
    nama: Optional[str] = None
    kategori: Optional[str] = None
    stok: Optional[int] = None
    satuan: Optional[str] = None
    kondisi: Optional[str] = None
    keterangan: Optional[str] = None

class PeminjamanCreate(BaseModel):
    peminjam_id: str
    barang_id: str
    jumlah: int
    tanggal_pinjam: str
    tanggal_kembali_rencana: str
    keterangan: Optional[str] = None

class PeminjamanStatusUpdate(BaseModel):
    status: str
    catatan_petugas: Optional[str] = None
    tanggal_kembali_actual: Optional[str] = None


# =====================
# AUTH ROUTES
# =====================

@api_router.get("/")
async def root():
    return {"message": "Sistem Informasi Inventory API"}

@api_router.post("/auth/login")
async def login(data: LoginRequest, response: Response):
    user = await db.users.find_one({"email": data.email.lower()})
    if not user or not verify_password(data.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Email atau password salah")

    user_id = str(user["_id"])
    access_token = create_access_token(user_id, user["email"])
    refresh_token = create_refresh_token(user_id)

    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=True, samesite="none", max_age=28800, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=True, samesite="none", max_age=604800, path="/")

    result = serialize_doc(user)
    result.pop("password_hash", None)
    # Sertakan access_token di response agar frontend bisa gunakan sebagai Bearer token
    result["access_token"] = access_token
    return result

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Berhasil logout"}

@api_router.get("/auth/me")
async def me(current_user: dict = Depends(get_current_user)):
    return current_user


# =====================
# USER ROUTES (admin only)
# =====================

@api_router.get("/users")
async def get_users(current_user: dict = Depends(require_admin)):
    users = await db.users.find({}, {"password_hash": 0}).to_list(1000)
    return [serialize_doc(u) for u in users]

@api_router.post("/users")
async def create_user(data: UserCreate, current_user: dict = Depends(require_admin)):
    if data.role not in ["admin", "petugas", "peminjam"]:
        raise HTTPException(status_code=400, detail="Role tidak valid. Pilih: admin, petugas, atau peminjam")
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email sudah terdaftar")
    user_doc = {
        "nama": data.nama,
        "email": data.email.lower(),
        "password_hash": hash_password(data.password),
        "role": data.role,
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    user_doc.pop("password_hash", None)
    return serialize_doc(user_doc)

@api_router.put("/users/{user_id}")
async def update_user(user_id: str, data: UserUpdate, current_user: dict = Depends(require_admin)):
    update_data = {}
    if data.nama is not None:
        update_data["nama"] = data.nama
    if data.email is not None:
        existing = await db.users.find_one({"email": data.email.lower(), "_id": {"$ne": ObjectId(user_id)}})
        if existing:
            raise HTTPException(status_code=400, detail="Email sudah digunakan")
        update_data["email"] = data.email.lower()
    if data.password is not None and data.password.strip():
        update_data["password_hash"] = hash_password(data.password)
    if data.role is not None:
        if data.role not in ["admin", "petugas", "peminjam"]:
            raise HTTPException(status_code=400, detail="Role tidak valid")
        update_data["role"] = data.role
    if not update_data:
        raise HTTPException(status_code=400, detail="Tidak ada data untuk diupdate")
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": update_data})
    user = await db.users.find_one({"_id": ObjectId(user_id)}, {"password_hash": 0})
    return serialize_doc(user)

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(require_admin)):
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="Tidak dapat menghapus akun sendiri")
    result = await db.users.delete_one({"_id": ObjectId(user_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User tidak ditemukan")
    return {"message": "User berhasil dihapus"}


# =====================
# BARANG ROUTES
# =====================

@api_router.get("/barang")
async def get_barang(current_user: dict = Depends(get_current_user)):
    barang_list = await db.barang.find({}).sort("nama", 1).to_list(1000)
    return [serialize_doc(b) for b in barang_list]

@api_router.post("/barang")
async def create_barang(data: BarangCreate, current_user: dict = Depends(require_staff)):
    existing = await db.barang.find_one({"kode": data.kode})
    if existing:
        raise HTTPException(status_code=400, detail="Kode barang sudah ada")
    barang_doc = {
        "kode": data.kode,
        "nama": data.nama,
        "kategori": data.kategori,
        "stok": data.stok,
        "satuan": data.satuan,
        "kondisi": data.kondisi,
        "keterangan": data.keterangan or "",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    result = await db.barang.insert_one(barang_doc)
    barang_doc["_id"] = result.inserted_id
    return serialize_doc(barang_doc)

@api_router.get("/barang/{barang_id}")
async def get_barang_by_id(barang_id: str, current_user: dict = Depends(get_current_user)):
    barang = await db.barang.find_one({"_id": ObjectId(barang_id)})
    if not barang:
        raise HTTPException(status_code=404, detail="Barang tidak ditemukan")
    return serialize_doc(barang)

@api_router.put("/barang/{barang_id}")
async def update_barang(barang_id: str, data: BarangUpdate, current_user: dict = Depends(require_staff)):
    update_data = {}
    for field in ["kode", "nama", "kategori", "stok", "satuan", "kondisi", "keterangan"]:
        value = getattr(data, field, None)
        if value is not None:
            update_data[field] = value
    update_data["updated_at"] = datetime.now(timezone.utc)
    await db.barang.update_one({"_id": ObjectId(barang_id)}, {"$set": update_data})
    barang = await db.barang.find_one({"_id": ObjectId(barang_id)})
    return serialize_doc(barang)

@api_router.delete("/barang/{barang_id}")
async def delete_barang(barang_id: str, current_user: dict = Depends(require_staff)):
    result = await db.barang.delete_one({"_id": ObjectId(barang_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Barang tidak ditemukan")
    return {"message": "Barang berhasil dihapus"}


# =====================
# PEMINJAMAN ROUTES
# =====================

@api_router.get("/peminjaman")
async def get_peminjaman(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "peminjam":
        peminjaman_list = await db.peminjaman.find(
            {"peminjam_id": current_user["id"]}
        ).sort("created_at", -1).to_list(1000)
    else:
        peminjaman_list = await db.peminjaman.find({}).sort("created_at", -1).to_list(1000)
    return [serialize_doc(p) for p in peminjaman_list]

@api_router.post("/peminjaman")
async def create_peminjaman(data: PeminjamanCreate, current_user: dict = Depends(get_current_user)):
    peminjam = await db.users.find_one({"_id": ObjectId(data.peminjam_id)})
    if not peminjam:
        raise HTTPException(status_code=404, detail="Peminjam tidak ditemukan")

    barang = await db.barang.find_one({"_id": ObjectId(data.barang_id)})
    if not barang:
        raise HTTPException(status_code=404, detail="Barang tidak ditemukan")
    if barang["stok"] < data.jumlah:
        raise HTTPException(status_code=400, detail=f"Stok tidak mencukupi. Stok tersedia: {barang['stok']}")

    peminjaman_doc = {
        "peminjam_id": data.peminjam_id,
        "peminjam_nama": peminjam["nama"],
        "barang_id": data.barang_id,
        "barang_nama": barang["nama"],
        "barang_kode": barang["kode"],
        "jumlah": data.jumlah,
        "satuan": barang.get("satuan", "unit"),
        "tanggal_pinjam": data.tanggal_pinjam,
        "tanggal_kembali_rencana": data.tanggal_kembali_rencana,
        "tanggal_kembali_actual": None,
        "status": "menunggu",
        "keterangan": data.keterangan or "",
        "catatan_petugas": "",
        "created_by": current_user["id"],
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.peminjaman.insert_one(peminjaman_doc)
    peminjaman_doc["_id"] = result.inserted_id
    return serialize_doc(peminjaman_doc)

@api_router.put("/peminjaman/{peminjaman_id}/status")
async def update_peminjaman_status(
    peminjaman_id: str,
    data: PeminjamanStatusUpdate,
    current_user: dict = Depends(require_staff)
):
    peminjaman = await db.peminjaman.find_one({"_id": ObjectId(peminjaman_id)})
    if not peminjaman:
        raise HTTPException(status_code=404, detail="Peminjaman tidak ditemukan")

    valid_statuses = ["menunggu", "dipinjam", "dikembalikan", "ditolak"]
    if data.status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Status tidak valid")

    update_data = {
        "status": data.status,
        "catatan_petugas": data.catatan_petugas or "",
        "updated_at": datetime.now(timezone.utc),
        "updated_by": current_user["id"]
    }

    old_status = peminjaman["status"]

    if data.status == "dipinjam" and old_status not in ["dipinjam"]:
        await db.barang.update_one(
            {"_id": ObjectId(peminjaman["barang_id"])},
            {"$inc": {"stok": -peminjaman["jumlah"]}}
        )

    if data.status == "dikembalikan" and old_status == "dipinjam":
        await db.barang.update_one(
            {"_id": ObjectId(peminjaman["barang_id"])},
            {"$inc": {"stok": peminjaman["jumlah"]}}
        )
        update_data["tanggal_kembali_actual"] = (
            data.tanggal_kembali_actual or datetime.now(timezone.utc).date().isoformat()
        )

    if data.status == "ditolak" and old_status == "dipinjam":
        await db.barang.update_one(
            {"_id": ObjectId(peminjaman["barang_id"])},
            {"$inc": {"stok": peminjaman["jumlah"]}}
        )

    await db.peminjaman.update_one({"_id": ObjectId(peminjaman_id)}, {"$set": update_data})
    peminjaman = await db.peminjaman.find_one({"_id": ObjectId(peminjaman_id)})
    return serialize_doc(peminjaman)

@api_router.delete("/peminjaman/{peminjaman_id}")
async def delete_peminjaman(peminjaman_id: str, current_user: dict = Depends(require_staff)):
    result = await db.peminjaman.delete_one({"_id": ObjectId(peminjaman_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Peminjaman tidak ditemukan")
    return {"message": "Peminjaman berhasil dihapus"}


# =====================
# DASHBOARD ROUTES
# =====================

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "peminjam":
        total = await db.peminjaman.count_documents({"peminjam_id": current_user["id"]})
        aktif = await db.peminjaman.count_documents({"peminjam_id": current_user["id"], "status": "dipinjam"})
        menunggu = await db.peminjaman.count_documents({"peminjam_id": current_user["id"], "status": "menunggu"})
        kembali = await db.peminjaman.count_documents({"peminjam_id": current_user["id"], "status": "dikembalikan"})
        return {
            "total_peminjaman": total,
            "peminjaman_aktif": aktif,
            "menunggu_persetujuan": menunggu,
            "peminjaman_dikembalikan": kembali
        }

    total_barang = await db.barang.count_documents({})
    stok_agg = await db.barang.aggregate([
        {"$group": {"_id": None, "total": {"$sum": "$stok"}}}
    ]).to_list(1)
    total_stok = stok_agg[0]["total"] if stok_agg else 0

    total_peminjaman = await db.peminjaman.count_documents({})
    peminjaman_aktif = await db.peminjaman.count_documents({"status": "dipinjam"})
    menunggu = await db.peminjaman.count_documents({"status": "menunggu"})
    dikembalikan = await db.peminjaman.count_documents({"status": "dikembalikan"})
    total_users = await db.users.count_documents({})
    total_peminjam = await db.users.count_documents({"role": "peminjam"})

    return {
        "total_barang": total_barang,
        "total_stok": total_stok,
        "total_peminjaman": total_peminjaman,
        "peminjaman_aktif": peminjaman_aktif,
        "menunggu_persetujuan": menunggu,
        "peminjaman_dikembalikan": dikembalikan,
        "total_users": total_users,
        "total_peminjam": total_peminjam
    }


# =====================
# LAPORAN ROUTES
# =====================

@api_router.get("/laporan")
async def get_laporan(
    tanggal_mulai: Optional[str] = None,
    tanggal_akhir: Optional[str] = None,
    status: Optional[str] = None,
    current_user: dict = Depends(require_staff)
):
    query = {}
    if tanggal_mulai and tanggal_akhir:
        query["tanggal_pinjam"] = {"$gte": tanggal_mulai, "$lte": tanggal_akhir}
    elif tanggal_mulai:
        query["tanggal_pinjam"] = {"$gte": tanggal_mulai}
    elif tanggal_akhir:
        query["tanggal_pinjam"] = {"$lte": tanggal_akhir}
    if status and status != "semua":
        query["status"] = status

    laporan = await db.peminjaman.find(query).sort("tanggal_pinjam", -1).to_list(10000)
    return [serialize_doc(l) for l in laporan]


# =====================
# SEED & STARTUP
# =====================

async def seed_data():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@inventory.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")

    existing_admin = await db.users.find_one({"email": admin_email})
    if existing_admin is None:
        await db.users.insert_one({
            "nama": "Administrator",
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin seeded: {admin_email}")
    elif not verify_password(admin_password, existing_admin.get("password_hash", "")):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )

    petugas_email = "petugas@inventory.com"
    if not await db.users.find_one({"email": petugas_email}):
        await db.users.insert_one({
            "nama": "Petugas Demo",
            "email": petugas_email,
            "password_hash": hash_password("petugas123"),
            "role": "petugas",
            "created_at": datetime.now(timezone.utc)
        })

    peminjam_email = "peminjam@inventory.com"
    if not await db.users.find_one({"email": peminjam_email}):
        await db.users.insert_one({
            "nama": "Budi Santoso",
            "email": peminjam_email,
            "password_hash": hash_password("peminjam123"),
            "role": "peminjam",
            "created_at": datetime.now(timezone.utc)
        })

    if await db.barang.count_documents({}) == 0:
        sample_barang = [
            {"kode": "ELK001", "nama": "Laptop Asus VivoBook", "kategori": "Elektronik", "stok": 5, "satuan": "unit", "kondisi": "baik", "keterangan": "Laptop untuk keperluan kantor"},
            {"kode": "ELK002", "nama": "Proyektor Epson EB-X41", "kategori": "Elektronik", "stok": 3, "satuan": "unit", "kondisi": "baik", "keterangan": "Proyektor untuk presentasi"},
            {"kode": "ELK003", "nama": "Speaker Bluetooth JBL", "kategori": "Elektronik", "stok": 4, "satuan": "unit", "kondisi": "baik", "keterangan": "Speaker portable"},
            {"kode": "FRN001", "nama": "Meja Lipat", "kategori": "Furnitur", "stok": 10, "satuan": "buah", "kondisi": "baik", "keterangan": "Meja lipat serbaguna"},
            {"kode": "FRN002", "nama": "Kursi Plastik", "kategori": "Furnitur", "stok": 50, "satuan": "buah", "kondisi": "baik", "keterangan": "Kursi untuk rapat"},
            {"kode": "ALT001", "nama": "Kamera Canon EOS", "kategori": "Alat Kantor", "stok": 2, "satuan": "unit", "kondisi": "baik", "keterangan": "Kamera dokumentasi"},
            {"kode": "ALT002", "nama": "Printer HP LaserJet", "kategori": "Alat Kantor", "stok": 3, "satuan": "unit", "kondisi": "baik", "keterangan": "Printer laser hitam putih"},
        ]
        now = datetime.now(timezone.utc)
        for b in sample_barang:
            b["created_at"] = now
            b["updated_at"] = now
        await db.barang.insert_many(sample_barang)
        logger.info("Sample barang seeded")

    await db.users.create_index("email", unique=True)
    try:
        await db.barang.create_index("kode", unique=True)
    except Exception:
        pass
    logger.info("Database indexes created")


@app.on_event("startup")
async def startup_event():
    await seed_data()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000")],
    allow_methods=["*"],
    allow_headers=["*"],
)
