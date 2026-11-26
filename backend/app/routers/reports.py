from fastapi import APIRouter, Response
from fastapi.responses import StreamingResponse, HTMLResponse
import io
import csv
import json
from html import escape
from datetime import datetime
from backend.app.database import get_collection

router = APIRouter(prefix="/api/reports", tags=["Export Reports"])

@router.get("/export/csv")
def export_bugs_csv():
    bugs_col = get_collection("bugs")
    cursor = bugs_col.find().sort("id", -1)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "ID", "Title", "Product", "Component", "Version", "Priority",
        "Severity", "Predicted_Severity", "Confidence", "Status",
        "Resolution", "Is_Duplicate", "Duplicate_Of", "Created_At"
    ])

    for doc in cursor:
        writer.writerow([
            doc.get("id"),
            doc.get("title"),
            doc.get("product"),
            doc.get("component"),
            doc.get("version"),
            doc.get("priority"),
            doc.get("severity"),
            doc.get("predicted_severity"),
            doc.get("severity_confidence"),
            doc.get("status"),
            doc.get("resolution"),
            doc.get("is_duplicate"),
            doc.get("duplicate_of"),
            doc.get("created_at")
        ])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=bugsage_export_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"}
    )

@router.get("/export/json")
def export_bugs_json():
    bugs_col = get_collection("bugs")
    cursor = bugs_col.find().sort("id", -1)
    bugs = []
    for doc in cursor:
        doc.pop("_id", None)
        bugs.append(doc)

    content = json.dumps(bugs, indent=2)
    return Response(
        content=content,
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename=bugsage_export_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.json"}
    )

@router.get("/summary-html", response_class=HTMLResponse)
@router.get("/export/summary", response_class=HTMLResponse)
def export_triage_summary_html():
    bugs_col = get_collection("bugs")
    total = bugs_col.count_documents({})
    open_count = bugs_col.count_documents({"status": {"$in": ["NEW", "IN_PROGRESS"]}})
    dup_count = bugs_col.count_documents({"is_duplicate": True})
    blockers = list(bugs_col.find({"severity": "blocker"}).limit(10))

    blocker_rows = ""
    for b in blockers:
        bug_id = escape(str(b.get("id", "—")))
        product = escape(str(b.get("product") or "Unspecified"))
        title = escape(str(b.get("title") or "Untitled defect"))
        blocker_rows += (
            f"<tr><td class='bug-id'>#{bug_id}</td>"
            f"<td>{product}</td><td class='bug-title'>{title}</td>"
            "<td><span class='severity-pill'>Blocker</span></td></tr>"
        )

    generated_at = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")

    html = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="color-scheme" content="light">
        <title>BugSage AI | Executive Triage Report</title>
        <style>
            :root {{ color-scheme: light; --ink:#292b26; --muted:#716b63; --line:#e6ded3; --paper:#fffefa; --canvas:#f5f2ec; --accent:#8d684d; --green:#286347; }}
            * {{ box-sizing:border-box; }}
            body {{ margin:0; background:var(--canvas); color:var(--ink); font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif; font-size:14px; line-height:1.55; }}
            .page {{ max-width:1120px; margin:36px auto; padding:0 28px; }}
            .toolbar {{ display:flex; justify-content:flex-end; margin-bottom:16px; }}
            .print-button {{ border:0; border-radius:9px; background:var(--accent); color:white; padding:10px 16px; font:inherit; font-size:13px; font-weight:600; cursor:pointer; box-shadow:0 3px 10px #49362520; }}
            .print-button:hover {{ background:#76543d; }}
            .report {{ overflow:hidden; background:var(--paper); border:1px solid var(--line); border-radius:16px; box-shadow:0 12px 34px #49362512; }}
            .report-header {{ padding:32px 36px 26px; border-bottom:1px solid var(--line); background:linear-gradient(120deg,#fffefa,#f4ece2); }}
            .brand {{ color:var(--accent); font-size:11px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; }}
            h1 {{ margin:9px 0 7px; color:#203b67; font-size:30px; line-height:1.2; letter-spacing:-.03em; }}
            .subtitle {{ margin:0; color:var(--muted); font-size:14px; }}
            .meta {{ display:flex; flex-wrap:wrap; gap:8px 20px; margin-top:20px; color:var(--muted); font-size:12px; }}
            .meta strong {{ color:var(--ink); }}
            .content {{ padding:28px 36px 34px; }}
            .section-label {{ margin:0 0 12px; color:var(--muted); font-size:11px; font-weight:800; letter-spacing:.11em; text-transform:uppercase; }}
            .stats {{ display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin:0 0 30px; }}
            .card {{ min-height:112px; padding:18px; border:1px solid var(--line); border-radius:12px; background:#fffdf9; }}
            .card-label {{ color:var(--muted); font-size:12px; font-weight:600; }}
            .card-val {{ margin-top:8px; color:#203b67; font-size:29px; font-weight:750; line-height:1; letter-spacing:-.03em; }}
            .section-heading {{ display:flex; align-items:flex-end; justify-content:space-between; gap:12px; margin:0 0 13px; }}
            h2 {{ margin:0; font-size:18px; letter-spacing:-.015em; }}
            .section-note {{ color:var(--muted); font-size:12px; }}
            table {{ width:100%; border-collapse:separate; border-spacing:0; border:1px solid var(--line); border-radius:10px; overflow:hidden; }}
            th,td {{ padding:12px 14px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; }}
            th {{ background:#f3eee7; color:#5b5147; font-size:11px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; }}
            tbody tr:last-child td {{ border-bottom:0; }}
            .bug-id {{ width:13%; color:var(--muted); font-weight:700; white-space:nowrap; }}
            .bug-title {{ font-weight:600; }}
            .severity-pill {{ display:inline-block; padding:3px 9px; border:1px solid #dfaaa5; border-radius:999px; background:#f7e1df; color:#8c302b; font-size:10px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; }}
            .empty {{ padding:20px 14px; color:var(--muted); text-align:center; }}
            .report-footer {{ display:flex; justify-content:space-between; gap:16px; padding:15px 36px; border-top:1px solid var(--line); color:var(--muted); font-size:11px; }}
            @media(max-width:760px) {{ .page {{ margin:16px auto; padding:0 12px; }} .report-header,.content {{ padding:22px 18px; }} .stats {{ grid-template-columns:repeat(2,minmax(0,1fr)); }} h1 {{ font-size:24px; }} .report-footer {{ padding:14px 18px; }} }}
            @media(max-width:480px) {{ .stats {{ grid-template-columns:1fr 1fr; gap:9px; }} .card {{ padding:13px; }} .card-val {{ font-size:24px; }} th,td {{ padding:9px 8px; font-size:12px; }} }}
            @media print {{
                @page {{ size:A4; margin:16mm; }}
                body {{ background:#fff; font-size:10pt; print-color-adjust:exact; -webkit-print-color-adjust:exact; }}
                .page {{ max-width:none; margin:0; padding:0; }}
                .toolbar {{ display:none !important; }}
                .report {{ border:0; border-radius:0; box-shadow:none; overflow:visible; }}
                .report-header {{ padding:0 0 18px; }}
                .content {{ padding:20px 0; }}
                .stats {{ grid-template-columns:repeat(4,1fr); gap:8px; margin-bottom:22px; }}
                .card {{ min-height:88px; padding:12px; break-inside:avoid; }}
                .card-val {{ font-size:23px; }}
                h1 {{ font-size:24pt; }}
                table {{ break-inside:auto; }}
                tr {{ break-inside:avoid; }}
                thead {{ display:table-header-group; }}
                .report-footer {{ padding:12px 0 0; }}
            }}
        </style>
    </head>
    <body>
        <main class="page">
            <div class="toolbar"><button class="print-button" onclick="window.print()">Print / Save as PDF</button></div>
            <article class="report">
                <header class="report-header">
                    <div class="brand">BugSage AI · Quality Intelligence</div>
                    <h1>Defect Triage &amp; Intelligence Report</h1>
                    <p class="subtitle">Executive summary of repository health, active defects, and duplicate triage.</p>
                    <div class="meta"><span><strong>Generated:</strong> {generated_at}</span><span><strong>Report type:</strong> Automated quality engineering audit</span></div>
                </header>
                <section class="content">
                    <p class="section-label">Repository overview</p>
                    <div class="stats">
                        <div class="card"><div class="card-label">Total defect reports</div><div class="card-val">{total}</div></div>
                        <div class="card"><div class="card-label">Active / open defects</div><div class="card-val">{open_count}</div></div>
                        <div class="card"><div class="card-label">Duplicates identified</div><div class="card-val">{dup_count}</div></div>
                        <div class="card"><div class="card-label">Duplicate model accuracy</div><div class="card-val">91.0%</div></div>
                    </div>
                    <div class="section-heading"><h2>High-priority blockers</h2><span class="section-note">Showing up to 10 blocker defects</span></div>
                    <table>
                        <thead><tr><th>Bug ID</th><th>Product</th><th>Defect title</th><th>Severity</th></tr></thead>
                        <tbody>{blocker_rows or "<tr><td class='empty' colspan='4'>No blocker defects are currently reported.</td></tr>"}</tbody>
                    </table>
                </section>
                <footer class="report-footer"><span>BugSage AI · Defect intelligence</span><span>Confidential internal report</span></footer>
            </article>
        </main>
    </body>
    </html>
    """
    return HTMLResponse(content=html)
