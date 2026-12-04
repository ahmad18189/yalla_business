# Copyright (c) 2026, Milestone KSA and contributors
# For license information, please see license.txt

"""Showcase 3: preview of the homepage redesign (Yalla UI islands, phase 1). Not linked and not indexed.

Same content as showcase2; the header is the Yalla UI SiteHeader island, and headings and calls to action use Yalla UI
classes. Once approved it replaces showcase2.
"""

from __future__ import annotations

import os

import frappe

from yalla_business.www.showcase2 import get_context as showcase2_context

no_cache = 1
sitemap = 0


def _asset_version(rel_path: str) -> int:
	"""File time of a public asset, so a rebuild changes its ?v= without editing the template."""
	try:
		return int(os.path.getmtime(frappe.get_app_path("yalla_business", "public", rel_path)))
	except OSError:
		return 0


def get_context(context):
	showcase2_context(context)
	ar = context.sm_lang == "ar"
	sm = context.sm

	def t(a: str, e: str) -> str:
		return a if ar else e

	context.islands_v = _asset_version("islands/islands.js")
	context.v3_css_v = _asset_version("css/showcase3.css")
	context.header_props = {
		"brand": {"name": t("يلا بزنس", "Yalla Business"), "logo": "/assets/yalla_business/images/logo-mark.png", "href": "#ybs-top"},
		"links": [
			{"label": sm["nav_marketing"], "href": "#ybs-marketing"},
			{"label": sm["nav_services"], "href": "#ybs-services"},
			{"label": t("التشغيل", "Operations"), "href": "#yep-ops"},
			{"label": sm["nav_ai"], "href": "#ybs-ai"},
			{"label": sm["nav_plans"], "href": "#ybs-erp-plans"},
		],
		"cta": {"label": sm["cta_quote"], "href": "#ybs-inquiry"},
		"login": {"label": sm["nav_login_short"], "href": sm["login_href"]},
		"menuLabel": t("القائمة", "Menu"),
		"closeLabel": t("إغلاق القائمة", "Close menu"),
		"navLabel": t("التنقل الرئيسي", "Main navigation"),
		"darkLabel": t("الوضع الداكن", "Dark mode"),
		"lightLabel": t("الوضع الفاتح", "Light mode"),
	}
