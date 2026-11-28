"""
Vinted Sniper Pro — Open-Source Lite CLI & Cloud Client
=======================================================
1) Offline Vinted landed-cost, buyer protection, and net profit / ROI calculator.
2) Authenticated client to check your Cloud SaaS plan/quota or run an AI appraisal.
"""

import argparse
import json
import os
import sys
import urllib.request
import urllib.error


def calculate_vinted_profit(buy_price: float, target_sell: float, shipping: float = 4.29) -> dict:
    """Calculates EU Vinted buyer protection (5% + €0.70), landed cost, net profit, and ROI."""
    buyer_protection = round(buy_price * 0.05 + 0.70, 2)
    total_cost = round(buy_price + buyer_protection + shipping, 2)
    net_profit = round(target_sell - total_cost, 2)
    roi_pct = round((net_profit / total_cost) * 100, 1) if total_cost > 0 else 0.0
    return {
        "buy_price_eur": buy_price,
        "buyer_protection_eur": buyer_protection,
        "shipping_eur": shipping,
        "total_cost_eur": total_cost,
        "target_sell_eur": target_sell,
        "net_profit_eur": net_profit,
        "roi_percent": roi_pct,
    }


def api_request(server_url: str, token: str, path: str, method: str = "GET", payload: dict = None) -> dict:
    url = server_url.rstrip("/") + path
    headers = {
        "Accept": "application/json",
        "X-Sniper-Token": token,
    }
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode("utf-8")

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        try:
            return json.loads(body)
        except Exception:
            return {"ok": False, "status": e.code, "message": body}
    except Exception as e:
        return {"ok": False, "message": f"Connection error: {e}"}


def main():
    parser = argparse.ArgumentParser(description="Vinted Sniper Pro — Open-Source Lite CLI")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_calc = sub.add_parser("calc", help="Calculate Vinted landed cost and net profit (Offline / Free)")
    p_calc.add_argument("--buy", type=float, required=True, help="Purchase price in EUR")
    p_calc.add_argument("--sell", type=float, required=True, help="Target resale price in EUR")
    p_calc.add_argument("--ship", type=float, default=4.29, help="Shipping fee in EUR (default: 4.29)")

    p_me = sub.add_parser("status", help="Check your Cloud SaaS plan and daily AI usage")
    p_me.add_argument("--server", default=os.environ.get("SNIPER_SERVER_URL", ""), help="Cloud Server URL")
    p_me.add_argument("--token", default=os.environ.get("SNIPER_API_TOKEN", ""), help="Personal API key (vsp_live_...)")

    p_an = sub.add_parser("analyze", help="Appraise a Vinted listing URL via Cloud AI")
    p_an.add_argument("--url", required=True, help="Vinted listing URL")
    p_an.add_argument("--server", default=os.environ.get("SNIPER_SERVER_URL", ""), help="Cloud Server URL")
    p_an.add_argument("--token", default=os.environ.get("SNIPER_API_TOKEN", ""), help="Personal API key")

    args = parser.parse_args()

    if args.cmd == "calc":
        res = calculate_vinted_profit(args.buy, args.sell, args.ship)
        print(json.dumps(res, indent=2))
        return

    if not args.server or not args.token:
        print("Error: provide --server and --token (or set SNIPER_SERVER_URL / SNIPER_API_TOKEN).", file=sys.stderr)
        sys.exit(1)

    if args.cmd == "status":
        print(json.dumps(api_request(args.server, args.token, "/api/saas/me", method="GET"), indent=2))
    elif args.cmd == "analyze":
        print(json.dumps(api_request(args.server, args.token, "/api/manual_analyze", method="POST", payload={"url": args.url}), indent=2))


if __name__ == "__main__":
    main()
