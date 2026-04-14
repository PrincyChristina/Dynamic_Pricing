"""
Machine Learning Models for Dynamic Pricing
- K-Means Clustering: Product segmentation
- Random Forest: Price prediction
"""

import pandas as pd
import numpy as np
import pickle
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import mean_absolute_error, r2_score

class PricingModel:
    def __init__(self):
        print("📂 Loading cleaned data...")
        try:
            self.df = pd.read_csv('data/cleaned_laptops.csv')
            print(f"✅ Loaded {len(self.df)} records\n")
        except:
            print("❌ File not found. Run 'python data_cleaning.py' first")
            exit()
        
        self.encoders = {}
        self.kmeans = None
        self.price_model = None
    
    def prepare_data(self):
        print("🔧 Preparing features...\n")
        
        # Encode categorical variables
        cat_cols = ['brand', 'processor', 'platform', 'storage_type']
        
        for col in cat_cols:
            le = LabelEncoder()
            self.df[f'{col}_encoded'] = le.fit_transform(self.df[col].astype(str))
            self.encoders[col] = le
        
        print("✓ Encoded categorical variables\n")
    
    def train_clustering(self):
        print("🎯 Training K-Means Clustering...\n")
        
        # Features for clustering
        features = ['price', 'rating', 'ram', 'storage_gb', 'processor_score', 'brand_encoded']
        X = self.df[features].fillna(0)
        
        # Train K-Means with 4 clusters
        self.kmeans = KMeans(n_clusters=4, random_state=42, n_init=10)
        self.df['cluster'] = self.kmeans.fit_predict(X)
        
        # Name clusters
        cluster_names = []
        for i in range(4):
            avg_price = self.df[self.df['cluster'] == i]['price'].mean()
            if avg_price < 35000:
                cluster_names.append('Budget')
            elif avg_price < 65000:
                cluster_names.append('Mid-Range')
            elif avg_price < 100000:
                cluster_names.append('Premium')
            else:
                cluster_names.append('High-End')
        
        self.df['cluster_name'] = self.df['cluster'].map(dict(enumerate(cluster_names)))
        
        print("✓ Clustering complete!")
        print(f"\nCluster Distribution:")
        print(self.df['cluster_name'].value_counts())
        print()
    
    def train_price_predictor(self):
        print("🌲 Training Random Forest Price Predictor...\n")
        
        # Features for prediction
        feature_cols = ['brand_encoded', 'processor_encoded', 'ram', 'storage_gb', 
                       'storage_type_encoded', 'screen_size', 'platform_encoded']
        
        X = self.df[feature_cols].fillna(0)
        y = self.df['price']
        
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        # Train model
        self.price_model = RandomForestRegressor(n_estimators=100, max_depth=15, random_state=42, n_jobs=-1)
        self.price_model.fit(X_train, y_train)
        
        # Evaluate
        y_pred = self.price_model.predict(X_test)
        mae = mean_absolute_error(y_test, y_pred)
        r2 = r2_score(y_test, y_pred)
        
        print(f"✓ Model trained!")
        print(f"  Mean Absolute Error: ₹{mae:,.0f}")
        print(f"  R² Score: {r2:.3f}\n")
        
        # Feature importance
        importance = pd.DataFrame({
            'feature': feature_cols,
            'importance': self.price_model.feature_importances_
        }).sort_values('importance', ascending=False)
        
        print("Top 5 Important Features:")
        for idx, row in importance.head(5).iterrows():
            print(f"  {row['feature']}: {row['importance']:.3f}")
        print()
    
    def predict_price(self, brand, processor, ram, storage_gb, storage_type, screen_size, platform):
        """Predict optimal price for a product"""
        
        # Encode inputs
        features = {
            'brand_encoded': self.encoders['brand'].transform([brand])[0] if brand in self.encoders['brand'].classes_ else 0,
            'processor_encoded': self.encoders['processor'].transform([processor])[0] if processor in self.encoders['processor'].classes_ else 0,
            'ram': ram,
            'storage_gb': storage_gb,
            'storage_type_encoded': self.encoders['storage_type'].transform([storage_type])[0],
            'screen_size': screen_size,
            'platform_encoded': self.encoders['platform'].transform([platform])[0]
        }
        
        # Create feature array
        X = np.array([[features[col] for col in ['brand_encoded', 'processor_encoded', 'ram', 
                                                   'storage_gb', 'storage_type_encoded', 
                                                   'screen_size', 'platform_encoded']]])
        
        # Predict
        predicted_price = self.price_model.predict(X)[0]
        
        # Get competitor prices
        similar = self.df[
            (self.df['brand'] == brand) & 
            (self.df['processor'] == processor) & 
            (self.df['ram'] == ram)
        ]
        
        if len(similar) > 0:
            comp_avg = similar['price'].mean()
            comp_min = similar['price'].min()
            comp_max = similar['price'].max()
        else:
            comp_avg = predicted_price
            comp_min = predicted_price * 0.9
            comp_max = predicted_price * 1.1
        
        # Calculate recommendations
        optimal_price = predicted_price * 1.15  # 15% margin
        competitive_price = comp_avg * 0.95  # 5% below average
        
        return {
            'predicted_price': round(predicted_price, 2),
            'optimal_price': round(optimal_price, 2),
            'competitive_price': round(competitive_price, 2),
            'competitor_avg': round(comp_avg, 2),
            'competitor_min': round(comp_min, 2),
            'competitor_max': round(comp_max, 2)
        }
    
    def save_models(self):
        print("💾 Saving models and data...\n")
        
        # Save models
        models = {
            'kmeans': self.kmeans,
            'price_model': self.price_model,
            'encoders': self.encoders
        }
        
        with open('data/ml_models.pkl', 'wb') as f:
            pickle.dump(models, f)
        
        # Save processed data
        self.df.to_csv('data/processed_laptops.csv', index=False)
        
        print("✓ Saved: data/ml_models.pkl")
        print("✓ Saved: data/processed_laptops.csv")
        
        print("\n" + "=" * 80)
        print("ML TRAINING COMPLETE")
        print("=" * 80)
        print(f"\nTotal products: {len(self.df)}")
        print(f"Clusters created: 4")
        print(f"Model accuracy: R² = {r2_score(self.df['price'][:1000], self.price_model.predict(self.df[['brand_encoded', 'processor_encoded', 'ram', 'storage_gb', 'storage_type_encoded', 'screen_size', 'platform_encoded']].fillna(0)[:1000])):.3f}")
        print("\n✅ Ready for MongoDB import and web app!")

def demo_prediction():
    """Demo price prediction"""
    print("\n" + "=" * 80)
    print("DEMO: PRICE PREDICTION")
    print("=" * 80)
    
    model = PricingModel()
    model.prepare_data()
    model.train_clustering()
    model.train_price_predictor()
    
    # Demo prediction
    print("\nExample Product:")
    print("  Brand: Dell")
    print("  Processor: Intel i5")
    print("  RAM: 8GB")
    print("  Storage: 512GB SSD")
    print("  Screen: 15.6 inch")
    print("  Platform: Amazon")
    
    result = model.predict_price('Dell', 'Intel i5', 8, 512, 'SSD', 15.6, 'Amazon')
    
    print("\nPrice Recommendations:")
    print(f"  Predicted Base Price: ₹{result['predicted_price']:,.0f}")
    print(f"  Optimal Price (15% margin): ₹{result['optimal_price']:,.0f}")
    print(f"  Competitive Price: ₹{result['competitive_price']:,.0f}")
    print(f"\nCompetitor Analysis:")
    print(f"  Average: ₹{result['competitor_avg']:,.0f}")
    print(f"  Min: ₹{result['competitor_min']:,.0f}")
    print(f"  Max: ₹{result['competitor_max']:,.0f}")
    
    model.save_models()

if __name__ == "__main__":
    demo_prediction()