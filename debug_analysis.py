#!/usr/bin/env python3
"""Check what the LLM actually returned"""
import os
from dotenv import load_dotenv
from supabase import create_client
import json

load_dotenv()

supabase = create_client(
    os.getenv('SUPABASE_URL'),
    os.getenv('SUPABASE_KEY')
)

# Get the most recent analysis
result = supabase.table('personality_analysis')\
    .select('*')\
    .order('created_at', desc=True)\
    .limit(1)\
    .execute()

if result.data:
    analysis = result.data[0]
    print("=== LATEST ANALYSIS ===")
    print(f"Analysis ID: {analysis.get('analysis_id')}")
    print(f"Created: {analysis.get('created_at')}")
    print("\n=== ANALYSIS_DATA (what LLM returned) ===")
    analysis_data = analysis.get('analysis_data')
    if analysis_data:
        print(json.dumps(analysis_data, indent=2)[:2000])  # First 2000 chars
        print("\n...")
        print(f"\nKeys in analysis_data: {analysis_data.keys() if isinstance(analysis_data, dict) else 'Not a dict'}")
    else:
        print("No analysis_data found!")
else:
    print("No analysis found in database")
