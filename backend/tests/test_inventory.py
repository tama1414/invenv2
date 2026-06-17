"""Backend tests for Sistem Informasi Inventory"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Helper: login and get session with cookies
def login_as(email, password):
    session = requests.Session()
    r = session.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": password})
    return session, r

class TestAuth:
    """Auth endpoint tests"""

    def test_login_admin_success(self):
        session, r = login_as("admin@inventory.com", "admin123")
        assert r.status_code == 200
        data = r.json()
        assert data["role"] == "admin"
        assert "access_token" not in data  # httpOnly cookie, not in body
        assert "email" in data

    def test_login_petugas_success(self):
        session, r = login_as("petugas@inventory.com", "petugas123")
        assert r.status_code == 200
        assert r.json()["role"] == "petugas"

    def test_login_peminjam_success(self):
        session, r = login_as("peminjam@inventory.com", "peminjam123")
        assert r.status_code == 200
        assert r.json()["role"] == "peminjam"

    def test_login_invalid_credentials(self):
        _, r = login_as("admin@inventory.com", "wrongpass")
        assert r.status_code == 401

    def test_me_endpoint(self):
        session, _ = login_as("admin@inventory.com", "admin123")
        r = session.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        assert r.json()["role"] == "admin"

    def test_logout(self):
        session, _ = login_as("admin@inventory.com", "admin123")
        r = session.post(f"{BASE_URL}/api/auth/logout")
        assert r.status_code == 200

    def test_httponly_cookie_set(self):
        session, r = login_as("admin@inventory.com", "admin123")
        # Cookies should be set on the session
        assert "access_token" in session.cookies or "access_token" in r.cookies


class TestUsers:
    """User management (admin-only) tests"""

    def test_get_users_as_admin(self):
        session, _ = login_as("admin@inventory.com", "admin123")
        r = session.get(f"{BASE_URL}/api/users")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_get_users_as_petugas_forbidden(self):
        session, _ = login_as("petugas@inventory.com", "petugas123")
        r = session.get(f"{BASE_URL}/api/users")
        assert r.status_code == 403

    def test_get_users_as_peminjam_forbidden(self):
        session, _ = login_as("peminjam@inventory.com", "peminjam123")
        r = session.get(f"{BASE_URL}/api/users")
        assert r.status_code == 403

    def test_create_and_delete_user(self):
        session, _ = login_as("admin@inventory.com", "admin123")
        data = {"nama": "TEST_User", "email": "TEST_temp@test.com", "password": "test123", "role": "peminjam"}
        r = session.post(f"{BASE_URL}/api/users", json=data)
        assert r.status_code == 200
        user_id = r.json()["id"]
        # Verify created
        r2 = session.get(f"{BASE_URL}/api/users")
        emails = [u["email"] for u in r2.json()]
        assert "TEST_temp@test.com".lower() in emails
        # Delete
        r3 = session.delete(f"{BASE_URL}/api/users/{user_id}")
        assert r3.status_code == 200


class TestBarang:
    """Barang CRUD tests"""

    def test_get_barang(self):
        session, _ = login_as("admin@inventory.com", "admin123")
        r = session.get(f"{BASE_URL}/api/barang")
        assert r.status_code == 200
        data = r.json()
        assert len(data) >= 7  # seeded 7 items

    def test_get_barang_as_peminjam(self):
        session, _ = login_as("peminjam@inventory.com", "peminjam123")
        r = session.get(f"{BASE_URL}/api/barang")
        assert r.status_code == 200  # peminjam can read barang

    def test_create_barang_as_staff(self):
        session, _ = login_as("petugas@inventory.com", "petugas123")
        data = {"kode": "TEST999", "nama": "TEST Barang", "kategori": "Test", "stok": 5, "satuan": "unit", "kondisi": "baik"}
        r = session.post(f"{BASE_URL}/api/barang", json=data)
        assert r.status_code == 200
        barang_id = r.json()["id"]
        # Cleanup
        session_admin, _ = login_as("admin@inventory.com", "admin123")
        session_admin.delete(f"{BASE_URL}/api/barang/{barang_id}")

    def test_create_barang_as_peminjam_forbidden(self):
        session, _ = login_as("peminjam@inventory.com", "peminjam123")
        data = {"kode": "TEST998", "nama": "TEST Barang2", "kategori": "Test", "stok": 1, "satuan": "unit", "kondisi": "baik"}
        r = session.post(f"{BASE_URL}/api/barang", json=data)
        assert r.status_code == 403


class TestPeminjaman:
    """Peminjaman tests"""

    def _get_barang_id(self, session):
        r = session.get(f"{BASE_URL}/api/barang")
        return r.json()[0]["id"]

    def _get_peminjam_id(self, session):
        r = session.get(f"{BASE_URL}/api/auth/me")
        return r.json()["id"]

    def test_create_peminjaman_as_peminjam(self):
        session, _ = login_as("peminjam@inventory.com", "peminjam123")
        peminjam_id = self._get_peminjam_id(session)
        barang_id = self._get_barang_id(session)
        data = {
            "peminjam_id": peminjam_id,
            "barang_id": barang_id,
            "jumlah": 1,
            "tanggal_pinjam": "2026-02-01",
            "tanggal_kembali_rencana": "2026-02-10"
        }
        r = session.post(f"{BASE_URL}/api/peminjaman", json=data)
        assert r.status_code == 200
        assert r.json()["status"] == "menunggu"
        return r.json()["id"]

    def test_peminjam_only_sees_own_peminjaman(self):
        session, _ = login_as("peminjam@inventory.com", "peminjam123")
        r = session.get(f"{BASE_URL}/api/peminjaman")
        assert r.status_code == 200
        data = r.json()
        peminjam_id = self._get_peminjam_id(session)
        for item in data:
            assert item["peminjam_id"] == peminjam_id

    def test_update_peminjaman_status_as_staff(self):
        # Create peminjaman first
        session_p, _ = login_as("peminjam@inventory.com", "peminjam123")
        peminjam_id = self._get_peminjam_id(session_p)
        barang_id = self._get_barang_id(session_p)
        r = session_p.post(f"{BASE_URL}/api/peminjaman", json={
            "peminjam_id": peminjam_id,
            "barang_id": barang_id,
            "jumlah": 1,
            "tanggal_pinjam": "2026-02-01",
            "tanggal_kembali_rencana": "2026-02-10"
        })
        pem_id = r.json()["id"]

        session_s, _ = login_as("petugas@inventory.com", "petugas123")
        r2 = session_s.put(f"{BASE_URL}/api/peminjaman/{pem_id}/status", json={"status": "dipinjam"})
        assert r2.status_code == 200
        assert r2.json()["status"] == "dipinjam"


class TestDashboard:
    """Dashboard stats tests"""

    def test_dashboard_admin(self):
        session, _ = login_as("admin@inventory.com", "admin123")
        r = session.get(f"{BASE_URL}/api/dashboard/stats")
        assert r.status_code == 200
        data = r.json()
        assert "total_barang" in data
        assert "total_peminjaman" in data

    def test_dashboard_peminjam(self):
        session, _ = login_as("peminjam@inventory.com", "peminjam123")
        r = session.get(f"{BASE_URL}/api/dashboard/stats")
        assert r.status_code == 200
        data = r.json()
        assert "total_peminjaman" in data
        assert "total_barang" not in data


class TestLaporan:
    """Laporan tests"""

    def test_laporan_as_staff(self):
        session, _ = login_as("petugas@inventory.com", "petugas123")
        r = session.get(f"{BASE_URL}/api/laporan")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_laporan_as_peminjam_forbidden(self):
        session, _ = login_as("peminjam@inventory.com", "peminjam123")
        r = session.get(f"{BASE_URL}/api/laporan")
        assert r.status_code == 403
