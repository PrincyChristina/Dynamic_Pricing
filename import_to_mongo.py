import pandas as pd
from pymongo import MongoClient

client = MongoClient('mongodb://localhost:27017/')
db = client['dynamic_pricing']
collection = db['laptops']

df = pd.read_csv('data/processed_laptops.csv')
df = df.where(pd.notna(df), None)

collection.delete_many({})
collection.insert_many(df.to_dict('records'))

print(f"✅ Imported {len(df)} products!")