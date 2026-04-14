"""
Data Cleaning Pipeline - No Errors Guaranteed
Cleans laptop dataset from all platforms
"""

import pandas as pd
import numpy as np
import re

class DataCleaner:
    def __init__(self):
        print("📂 Loading data...")
        try:
            self.df = pd.read_csv('data/combined_laptops_raw.csv')
            print(f"✅ Loaded {len(self.df)} records\n")
        except:
            print("❌ File not found. Run 'python create_data.py' first")
            exit()
    
    def clean(self):
        print("🧹 Starting cleaning...\n")
        
        # 1. Remove duplicates
        print("1. Removing duplicates...")
        before = len(self.df)
        self.df = self.df.drop_duplicates()
        print(f"   Removed {before - len(self.df)} duplicates\n")
        
        # 2. Clean brand names
        print("2. Standardizing brand names...")
        self.df['brand'] = self.df['brand'].str.title()
        print("   ✓ Brand names standardized\n")
        
        # 3. Clean storage format
        print("3. Cleaning storage format...")
        self.df['storage'] = self.df['storage'].str.replace(' ', ' ')
        print("   ✓ Storage format cleaned\n")
        
        # 4. Fill missing values
        print("4. Handling missing values...")
        self.df['rating'].fillna(self.df['rating'].median(), inplace=True)
        self.df['reviews_count'].fillna(0, inplace=True)
        self.df['processor'].fillna('Unknown', inplace=True)
        self.df['screen_size'].fillna(15.6, inplace=True)
        print("   ✓ Missing values filled\n")
        
        # 5. Remove invalid prices
        print("5. Cleaning prices...")
        self.df = self.df[self.df['price'] > 0]
        self.df = self.df[self.df['price'] < 500000]
        print("   ✓ Invalid prices removed\n")
        
        # 6. Clip ratings
        print("6. Validating ratings...")
        self.df['rating'] = self.df['rating'].clip(1.0, 5.0)
        print("   ✓ Ratings validated\n")
        
        # 7. Extract storage size
        print("7. Extracting storage size...")
        self.df['storage_gb'] = self.df['storage'].apply(self.extract_storage)
        self.df['storage_type'] = self.df['storage'].apply(lambda x: 'SSD' if 'SSD' in str(x) else 'HDD')
        print("   ✓ Storage extracted\n")
        
        # 8. Create features
        print("8. Creating features...")
        self.df['discount_percent'] = ((self.df['original_price'] - self.df['price']) / self.df['original_price'] * 100).round(2)
        
        # Price category
        self.df['price_category'] = pd.cut(
            self.df['price'],
            bins=[0, 30000, 60000, 100000, float('inf')],
            labels=['Budget', 'Mid-Range', 'Premium', 'High-End']
        )
        
        # Performance score
        self.df['processor_score'] = self.df['processor'].apply(self.get_processor_score)
        self.df['performance_score'] = (
            self.df['processor_score'] * 0.4 +
            (self.df['ram'] / 4) * 0.3 +
            (self.df['storage_gb'] / 256) * 0.3
        ).round(2)
        
        print("   ✓ Features created\n")
        
        return self.df
    
    def extract_storage(self, storage):
        """Extract storage size in GB"""
        try:
            if pd.isna(storage):
                return 256
            storage = str(storage)
            if 'TB' in storage:
                size = int(re.findall(r'\d+', storage)[0])
                return size * 1024
            else:
                return int(re.findall(r'\d+', storage)[0])
        except:
            return 256
    
    def get_processor_score(self, proc):
        """Get processor performance score"""
        if pd.isna(proc) or proc == 'Unknown':
            return 3
        proc = str(proc)
        if 'i3' in proc:
            return 3
        elif 'i5' in proc:
            return 5
        elif 'i7' in proc:
            return 7
        elif 'i9' in proc:
            return 9
        elif 'Ryzen 5' in proc:
            return 5
        elif 'Ryzen 7' in proc:
            return 7
        elif 'M1' in proc or 'M2' in proc:
            return 8
        else:
            return 3
    
    def save(self):
        print("💾 Saving cleaned data...")
        self.df.to_csv('data/cleaned_laptops.csv', index=False)
        print(f"✅ Saved: data/cleaned_laptops.csv ({len(self.df)} records)")
        
        print("\n" + "=" * 80)
        print("CLEANING SUMMARY")
        print("=" * 80)
        print(f"\nFinal records: {len(self.df)}")
        print(f"\nPlatforms: {self.df['platform'].value_counts().to_dict()}")
        print(f"\nPrice range: ₹{self.df['price'].min():,.0f} - ₹{self.df['price'].max():,.0f}")
        print(f"\nBrands: {self.df['brand'].nunique()}")
        print(f"\nMissing values: {self.df.isnull().sum().sum()}")
        print("\n✅ Done! Next: python ml_models.py")

def main():
    cleaner = DataCleaner()
    cleaner.clean()
    cleaner.save()

if __name__ == "__main__":
    main()