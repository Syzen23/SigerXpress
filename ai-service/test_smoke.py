"""Quick smoke test for POST /optimize-route."""
import json, urllib.request

payload = json.dumps({
    "origin": {
        "name": "Gudang Jakarta",
        "lat": -6.2088,
        "lng": 106.8456
    },
    "destinations": [
        {"name": "Toko Bogor", "lat": -6.5971, "lng": 106.8060},
        {"name": "Toko Bandung", "lat": -6.9175, "lng": 107.6191},
        {"name": "Toko Depok", "lat": -6.4025, "lng": 106.7942},
        {"name": "Toko Bekasi", "lat": -6.2383, "lng": 106.9756},
    ],
}).encode()

req = urllib.request.Request(
    "http://localhost:8000/optimize-route",
    data=payload,
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(req) as resp:
    result = json.loads(resp.read())
    print(json.dumps(result, indent=2, ensure_ascii=False))
