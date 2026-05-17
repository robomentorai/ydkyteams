"""
Quick output-quality check for specific test images.
Usage: python tests/run_output_checks.py
"""
import os, sys, json, requests

BACKEND = 'http://127.0.0.1:8080'
IMAGES = os.path.join(os.path.dirname(__file__), 'images', 'handwriting')

CASES = [
    {'file': '43_year_old.jpg',         'name': 'Alex',    'age': 43},
    {'file': 'change_43_year_old.jpg',  'name': 'Alex',    'age': 43},
    {'file': 'creative_fathima.jpg',    'name': 'Fathima', 'age': 28},
    {'file': 'special_11_year_old.JPG', 'name': 'Sam',     'age': 11},
    {'file': 'potential_positive_11.jpg','name': 'Sam',    'age': 11},
]

BOLD  = '\033[1m'
GREEN = '\033[92m'
CYAN  = '\033[96m'
YELLOW= '\033[93m'
RED   = '\033[91m'
RESET = '\033[0m'

def section(label, value, color=RESET):
    print(f"  {CYAN}{label:<22}{RESET} {color}{value}{RESET}")

def run_case(case):
    path = os.path.join(IMAGES, case['file'])
    if not os.path.exists(path):
        print(f"{RED}  [SKIP] File not found: {case['file']}{RESET}")
        return

    print(f"\n{BOLD}{'='*60}{RESET}")
    print(f"{BOLD}{case['name']}, age {case['age']} — {case['file']}{RESET}")
    print(f"{BOLD}{'='*60}{RESET}")

    with open(path, 'rb') as f:
        resp = requests.post(
            f'{BACKEND}/api/llm/analyze',
            files={'handwriting_image': (case['file'], f, 'image/jpeg')},
            data={
                'user_data': json.dumps({'name': case['name'], 'age': case['age']}),
                'analysis_result': json.dumps({}),
            },
            timeout=180,
        )

    if resp.status_code != 200:
        print(f"{RED}  HTTP {resp.status_code}: {resp.text[:200]}{RESET}")
        return

    data = resp.json()
    if not data.get('success'):
        print(f"{RED}  FAILED: {data.get('error')}{RESET}")
        return

    cards = data.get('cards_data', {})
    p = cards.get('personality_card', {})
    c = cards.get('character_card', {})
    g = cards.get('growth_card', {})

    # ── Personality card ──────────────────────────────────────────────────
    print(f"\n{BOLD}[PERSONALITY CARD]{RESET}")
    section('Name',           p.get('name', '—'))
    section('Persona',        p.get('persona', '—'), YELLOW)
    section('Brain Type',     p.get('brainType', '—'), GREEN)
    section('One Liner',      p.get('oneLiner', '—'))
    section('Rarity',         p.get('rarityNote', '—'))
    section('Share Caption',  p.get('shareCaption', '—'))
    bal = p.get('brainBalance', {})
    section('Brain Balance',  f"Left {bal.get('leftPercent','?')}%  Right {bal.get('rightPercent','?')}%")

    # ── Character card ────────────────────────────────────────────────────
    print(f"\n{BOLD}[CHARACTER CARD]{RESET}")
    lb = c.get('lifeBalance', {})
    section('Conformity Style', lb.get('conformityStyle', '—'), YELLOW)
    section('Social Battery',   lb.get('socialBattery', '—'))
    section('Outlook',          c.get('generalOutlook', '—'))

    crisis = c.get('crisisMode', {})
    section('Crisis Label',  crisis.get('label', '—'), RED)
    section('Crisis Trigger',crisis.get('trigger', '—'))

    # ── Careers ───────────────────────────────────────────────────────────
    career_alignment = g.get('careerAlignment', {})
    specific_roles   = career_alignment.get('specificRoles', [])
    best_fit         = career_alignment.get('bestFitAreas', [])
    rationale        = career_alignment.get('careerRationale', '')
    work_env         = career_alignment.get('workEnvironment', '')
    print(f"\n{BOLD}[CAREERS & ROLES]{RESET}")
    if rationale:
        section('Rationale', rationale[:100])
    if best_fit:
        section('Best Fit Areas', ', '.join(str(a) for a in best_fit))
    if specific_roles:
        for i, role in enumerate(specific_roles[:5]):
            section(f'Role {i+1}', str(role), GREEN)
    else:
        section('Roles', f'{RED}EMPTY — check careerAlignment in growth_card{RESET}')
    if work_env:
        section('Work Env', work_env[:80])

    # ── Growth card misc ─────────────────────────────────────────────────
    print(f"\n{BOLD}[GROWTH]{RESET}")
    tips = g.get('growthTips') or g.get('selfImprovementDaily', [])
    if isinstance(tips, list):
        for t in tips[:3]:
            section('Tip', str(t)[:80])
    motivation = g.get('motivation', '')
    if motivation:
        section('Motivation', str(motivation)[:100])

    print()

if __name__ == '__main__':
    for case in CASES:
        run_case(case)

print(f"\n{GREEN}Done.{RESET}\n")
