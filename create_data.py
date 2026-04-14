"""
Simple Dataset Creator - No Errors
Creates 5000 products per platform (Amazon, Flipkart, Walmart, eBay)
Total: 20,000 records
"""

import pandas as pd
import numpy as np
import random
from datetime import datetime, timedelta

np.random.seed(42)
random.seed(42)

def create_platform_data(platform, num_records=5000):
    """Create clean dataset for one platform"""
    
    print(f"Creating {num_records} records for {platform}...")
    
    brands = ['Dell', 'HP', 'Lenovo', 'Asus', 'Acer', 'Apple', 'MSI', 'Samsung']
    series = ['Inspiron', 'Pavilion', 'IdeaPad', 'VivoBook', 'Aspire', 'MacBook', 'Prestige', 'Galaxy Book']
    processors = ['Intel i3', 'Intel i5', 'Intel i7', 'Intel i9', 'AMD Ryzen 5', 'AMD Ryzen 7', 'Apple M1', 'Apple M2']
    ram_options = [4, 8, 16, 32]
    storage_options = ['256GB SSD', '512GB SSD', '1TB SSD', '256GB HDD', '512GB HDD', '1TB HDD']
    screen_sizes = [13.3, 14, 15.6, 16, 17.3]
    
    data = []
    
    for i in range(num_records):
        brand = random.choice(brands)
        processor = random.choice(processors)
        ram = random.choice(ram_options)
        storage = random.choice(storage_options)
        screen = random.choice(screen_sizes)
        
        # Simple price calculation
        base_price = 20000
        
        if 'i5' in processor:
            base_price += 15000
        elif 'i7' in processor:
            base_price += 25000
        elif 'i9' in processor:
            base_price += 40000
        elif 'Ryzen 5' in processor:
            base_price += 13000
        elif 'Ryzen 7' in processor:
            base_price += 22000
        elif 'M1' in processor or 'M2' in processor:
            base_price += 50000
        
        base_price += ram * 1500
        
        if 'SSD' in storage:
            if '256GB' in storage:
                base_price += 3000
            elif '512GB' in storage:
                base_price += 6000
            elif '1TB' in storage:
                base_price += 12000
        
        if brand == 'Apple':
            base_price *= 1.5
        
        # Platform variance
        if platform == 'Flipkart':
            base_price *= 0.96
        elif platform == 'Walmart':
            base_price *= 1.05
        elif platform == 'eBay':
            base_price *= 0.94
        
        price = round(base_price + random.uniform(-5000, 5000), 2)
        original_price = round(price * random.uniform(1.05, 1.20), 2)
        
        rating = round(random.uniform(3.0, 5.0), 1)
        reviews = random.randint(10, 2000)
        
        name = f"{brand} {random.choice(series)} {processor} {ram}GB RAM {storage} {screen} inch Laptop"
        
        # Add some nulls randomly
        if random.random() < 0.08:
            rating = None
        if random.random() < 0.06:
            reviews = None
        if random.random() < 0.05:
            processor = None
        if random.random() < 0.04:
            screen = None
        
        # Add duplicates
        if i > 0 and random.random() < 0.03:
            data.append(data[-1].copy())
            continue
        
        # Add formatting issues
        if random.random() < 0.1:
            brand = brand.upper()
        elif random.random() < 0.1:
            brand = brand.lower()
        
        if random.random() < 0.1:
            storage = storage.replace(' ', '')
        
        record = {
            'platform': platform,
            'name': name,
            'price': price,
            'original_price': original_price,
            'rating': rating,
            'reviews_count': reviews,
            'brand': brand,
            'processor': processor,
            'ram': ram,
            'storage': storage,
            'screen_size': screen,
            'url': f"https://www.{platform.lower()}.com/product/{random.randint(100000, 999999)}",
            'scraped_date': (datetime.now() - timedelta(days=random.randint(0, 7))).strftime('%Y-%m-%d')
        }
        
        data.append(record)
    
    df = pd.DataFrame(data)
    
    # Save individual file
    filename = f"data/{platform.lower()}_laptops.csv"
    df.to_csv(filename, index=False)
    print(f"✅ Saved: {filename} ({len(df)} records)")
    
    return df

def main():
    import os
    os.makedirs('data', exist_ok=True)
    
    print("\n" + "=" * 80)
    print(" " * 25 + "DATASET CREATION")
    print(" " * 15 + "Creating 5000 records per platform")
    print("=" * 80 + "\n")
    
    platforms = ['Amazon', 'Flipkart', 'Walmart', 'eBay']
    all_data = []
    
    for platform in platforms:
        df = create_platform_data(platform, 5000)
        all_data.append(df)
    
    # Combine all
    print("\nCombining all platforms...")
    combined = pd.concat(all_data, ignore_index=True)
    combined.to_csv('data/combined_laptops_raw.csv', index=False)
    
    print(f"\n✅ Combined file: data/combined_laptops_raw.csv ({len(combined)} records)")
    
    print("\n" + "=" * 80)
    print("SUMMARY")
    print("=" * 80)
    print(f"\nTotal records: {len(combined)}")
    print(f"\nPlatform distribution:")
    print(combined['platform'].value_counts())
    print(f"\nPrice range: ₹{combined['price'].min():,.0f} - ₹{combined['price'].max():,.0f}")
    
    print("\n✅ Done! Next: python data_cleaning.py")

if __name__ == "__main__":
    main()