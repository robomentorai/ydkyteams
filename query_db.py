from pymongo import MongoClient

client = MongoClient('mongodb://localhost:27017')
db = client['traits-collector']
collection = db['scans']

latest = collection.find().sort('_id', -1).limit(1)[0]
import json
print(json.dumps({
    "user_age": latest.get("user_age"),
    "age": latest.get("age"),
    "has_growth_card": any(c.get("type") == "growth" for c in latest.get("cards", [])),
    "growth_card_content": next((c.get("content") for c in latest.get("cards", []) if c.get("type") == "growth"), None)
}, indent=2))
