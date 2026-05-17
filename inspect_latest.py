import json
from database import application_database

res = application_database.client.table('personality_analysis').select('*').order('created_at', desc=True).limit(1).execute()
if res.data:
    data = res.data[0]['analysis_data']
    if isinstance(data, str):
        data = json.loads(data)
    
    # The growth card data:
    if 'growth_card' in data:
        print("GROWTH CARD KEYS:", data['growth_card'].keys())
        if 'parentingAdvice' in data['growth_card']:
            print("PARENTING ADVICE:", data['growth_card']['parentingAdvice'])
        else:
            print("NO PARENTING ADVICE FOUND!")
        if 'selfImprovementPlan' in data['growth_card']:
            print("SELF IMPROVEMENT PLAN:", data['growth_card']['selfImprovementPlan'])
        else:
            print("NO SELF IMPROVEMENT PLAN FOUND!")
    else:
        print("NO GROWTH CARD FOUND!")
else:
    print("NO DATA")
