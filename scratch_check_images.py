import sys
import json
from dotenv import load_dotenv
load_dotenv()
from database import Database

db = Database()

update_data = {
    'image_url': None
}

res = db.client.table('users').update(update_data).eq('id', '3c531f7f-a1c8-4be2-a335-c61d36d46eb9').execute()
