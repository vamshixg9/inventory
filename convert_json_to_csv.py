#!/usr/bin/env python3
"""
Convert final_assets.json to CSV for Supabase import
Usage: python convert_json_to_csv.py
"""

import json
import csv
import sys
from pathlib import Path

def convert_json_to_csv(json_file='server/data/final_assets.json', csv_file='assets_import.csv'):
    """Convert JSON assets to CSV format for Supabase import"""
    
    try:
        # Read JSON file
        print(f"📖 Reading {json_file}...")
        with open(json_file, 'r', encoding='utf-8') as f:
            assets = json.load(f)
        
        print(f"✅ Found {len(assets)} assets")
        
        # Define CSV columns (matching Supabase schema)
        csv_columns = [
            'id', 'name', 'room', 'building', 'floor', 
            'lat', 'lon', 'type', 'status', 'condition', 
            'notes', 'description', 'image_url'
        ]
        
        # Write to CSV
        print(f"📝 Writing to {csv_file}...")
        with open(csv_file, 'w', encoding='utf-8', newline='') as f:
            writer = csv.DictWriter(f, fieldnames=csv_columns)
            writer.writeheader()
            
            for asset in assets:
                # Map JSON fields to CSV columns
                row = {
                    'id': asset.get('id', ''),
                    'name': asset.get('name', ''),
                    'room': asset.get('room', ''),
                    'building': asset.get('building', ''),
                    'floor': asset.get('floor', ''),
                    'lat': asset.get('lat', ''),
                    'lon': asset.get('lon', ''),
                    'type': asset.get('type', ''),
                    'status': asset.get('status', ''),
                    'condition': asset.get('condition', ''),
                    'notes': asset.get('notes', ''),
                    'description': asset.get('description', ''),
                    'image_url': ''  # Will be empty initially, images need to be re-uploaded
                }
                writer.writerow(row)
        
        print(f"✅ Successfully created {csv_file}")
        print(f"📊 Total rows: {len(assets)}")
        print(f"\n🔔 NOTE: Image URLs are empty. You'll need to:")
        print(f"   1. Re-upload images to Supabase Storage")
        print(f"   2. Update image_url field in database")
        
        return True
        
    except FileNotFoundError:
        print(f"❌ Error: {json_file} not found!")
        print(f"   Make sure you're running this from the project root directory")
        return False
    except json.JSONDecodeError:
        print(f"❌ Error: Invalid JSON in {json_file}")
        return False
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return False

if __name__ == '__main__':
    success = convert_json_to_csv()
    sys.exit(0 if success else 1)