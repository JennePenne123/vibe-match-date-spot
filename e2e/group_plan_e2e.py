"""End-to-end test for group dates with all Supabase calls stubbed.

A member opens the group, picks a mood once, the server-side answer is sent
through submit_group_mood, and the stored shared suggestions are shown.

Run with:  python3 e2e/group_plan_e2e.py
"""
import asyncio, json, time
from pathlib import Path
from playwright.async_api import async_playwright, expect

SCREENSHOTS = Path("/tmp/browser/group-plan-e2e/screenshots")
SCREENSHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)
BASE = "http://localhost:8080"
REF = "dfjwubatslzblagthbdw"
UID = "11111111-1111-1111-1111-111111111111"
MIA = "22222222-2222-2222-2222-222222222222"
TOM = "33333333-3333-3333-3333-333333333333"
GID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
STATE = {"submitted": None}
RESULTS = [
    {"id": "v1", "name": "Bangkok Garden", "address": "Teststraße 1, 49074 Osnabrück", "cuisine": "Thai", "rating": 4.6, "score": 92,
     "match": {"who": "all", "count": 2, "of": 2, "picks": ["thai"], "vibes": ["romantic"]}},
    {"id": "v2", "name": "Trattoria Roma", "address": "Teststraße 2, 49074 Osnabrück", "cuisine": "Italian", "rating": 4.4, "score": 86,
     "match": {"who": "some", "count": 1, "of": 2, "picks": ["italian"], "vibes": []}},
    {"id": "v3", "name": "Seoul Kitchen", "address": "Teststraße 3, 49074 Osnabrück", "cuisine": "Korean", "rating": 4.2, "score": 84,
     "match": {"who": "none", "count": 0, "of": 2, "picks": [], "vibes": []}},
]

def session():
    user = {"id": UID, "aud": "authenticated", "role": "authenticated", "email": "e2e@example.test",
            "user_metadata": {"name": "Lenny Test"}, "app_metadata": {"provider": "email"}, "created_at": "2026-01-01T00:00:00Z"}
    return {"access_token": "e2e-access-token", "refresh_token": "e2e-refresh-token", "token_type": "bearer",
            "expires_in": 3600, "expires_at": int(time.time()) + 3600, "user": user}

def group():
    return {"id": GID, "name": "Date mit Mia, Tom", "creator_id": MIA, "venue_id": None, "proposed_date": None, "max_members": 3,
            "status": "planning", "invite_token": "abc", "group_compatibility_score": 0, "merged_preferences": {},
            "category": "food", "results": RESULTS if STATE["submitted"] else None, "results_at": None,
            "created_at": "2026-12-20T12:00:00Z", "updated_at": "2026-12-20T12:00:00Z"}

def members():
    mine = bool(STATE["submitted"])
    return [
        {"id": "m1", "group_id": GID, "user_id": MIA, "role": "creator", "invitation_status": "accepted", "preferences_submitted": True, "created_at": "2026-12-20T12:00:00Z"},
        {"id": "m2", "group_id": GID, "user_id": UID, "role": "member", "invitation_status": "accepted" if mine else "pending", "preferences_submitted": mine, "created_at": "2026-12-20T12:00:01Z"},
        {"id": "m3", "group_id": GID, "user_id": TOM, "role": "member", "invitation_status": "pending", "preferences_submitted": False, "created_at": "2026-12-20T12:00:02Z"},
    ]

async def handler(route):
    req = route.request; url = req.url
    async def js(payload, status=200):
        await route.fulfill(status=status, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps(payload))
    if req.method == "OPTIONS":
        return await route.fulfill(status=204, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"})
    want_obj = "pgrst.object" in (req.headers.get("accept") or "")
    if "/auth/v1/user" in url: return await js(session()["user"])
    if "/auth/v1/token" in url: return await js(session())
    if "/rest/v1/rpc/submit_group_mood" in url:
        STATE["submitted"] = json.loads(req.post_data); return await js("ok")
    if "/rest/v1/date_group_members" in url: return await js(members())
    if "/rest/v1/date_groups" in url: return await js(group() if want_obj else [group()])
    if "/rest/v1/profiles_safe" in url:
        return await js([{"id": MIA, "name": "Mia Muster", "avatar_url": None}, {"id": UID, "name": "Lenny Test", "avatar_url": None}, {"id": TOM, "name": "Tom Beispiel", "avatar_url": None}])
    if "/functions/v1/" in url: return await js({})
    if want_obj: return await js({"code": "PGRST116", "message": "0 rows"}, 406)
    await js([])

async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 402, "height": 1400}, locale="de-DE")
        await context.route(f"https://{REF}.supabase.co/**", handler)
        page = await context.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        try:
            await page.goto(BASE, wait_until="domcontentloaded")
            await page.evaluate("(s) => { localStorage.clear(); localStorage.setItem(s.key, s.session); localStorage.setItem('i18nextLng','de'); localStorage.setItem('hioutz-cookie-consent','{}'); }",
                                {"key": f"sb-{REF}-auth-token", "session": json.dumps(session())})
            await page.goto(f"{BASE}/group-dates?open={GID}", wait_until="domcontentloaded")
            sheet = page.get_by_role("dialog")
            await expect(sheet.get_by_text("1 von 3 haben geantwortet")).to_be_visible()
            consent = page.get_by_role("button", name="Nur notwendige")
            if await consent.count():
                await consent.first.click()
            await expect(sheet.get_by_role("heading", name="Eure Vorschläge")).to_have_count(0)
            print("check 1 ok: link opens the group, one answer so far, no suggestions yet")

            await sheet.get_by_role("button", name="Thailändisch", exact=True).click()
            await sheet.get_by_role("button", name="Romantisch").click()
            await page.screenshot(path=str(SCREENSHOTS / "1_mood.png"))
            await sheet.get_by_role("button", name="Stimmung abschicken", exact=True).click()
            await expect(sheet.get_by_role("heading", name="Eure Vorschläge")).to_be_visible()
            sent = STATE["submitted"]
            assert sent == {"_group_id": GID, "_cuisines": ["thai"], "_vibes": ["romantic"], "_venue_types": []}, sent
            print("check 2 ok: mood sent to the server once, nothing ranked on the device")

            await expect(sheet.get_by_text("2 von 3 haben geantwortet")).to_be_visible()
            await expect(sheet.get_by_text("Alle in der Gruppe sehen dieselben Orte.")).to_be_visible()
            cards = sheet.get_by_role("listitem").filter(has=page.get_by_role("heading", level=3))
            await expect(cards).to_have_count(3)
            await expect(cards.nth(0)).to_contain_text("Bangkok Garden")
            await expect(cards.nth(0)).to_contain_text("Das wollt ihr alle: Thailändisch")
            await expect(cards.nth(1)).to_contain_text("Wunsch von 1 von 2: Italienisch")
            await expect(sheet.get_by_role("button", name="Stimmung abschicken", exact=True)).to_have_count(0)
            await page.screenshot(path=str(SCREENSHOTS / "2_results.png"))
            print("check 3 ok: the three stored suggestions are shown in stored order, mood can't be sent twice")

            await sheet.get_by_role("tab", name="Chat").click()
            await expect(sheet.get_by_placeholder("Nachricht schreiben...")).to_be_visible()
            print("check 4 ok: chat is still reachable")
        except Exception:
            print("FAILED at", page.url)
            print(await page.locator("body").aria_snapshot())
            await page.screenshot(path=str(SCREENSHOTS / "failure.png"))
            raise
        await browser.close()

asyncio.run(main())
