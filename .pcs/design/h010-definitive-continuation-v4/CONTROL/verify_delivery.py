"""Validación estructural de entrega LOCAL. No certifica la calidad semántica.
Uso: python verify_delivery.py acceptance.json --repo C:\ruta\workspace
Paths de evidencia: relativos al repositorio. No editar este control para obtener PASS.
"""
import argparse, json, pathlib, sys
ap=argparse.ArgumentParser()
ap.add_argument("manifest")
ap.add_argument("--repo", required=True)
args=ap.parse_args()
manifest=json.loads(pathlib.Path(args.manifest).read_text(encoding="utf-8"))
repo=pathlib.Path(args.repo).resolve()
errors=[]
def check(ok,msg):
    if not ok: errors.append(msg)
def unique(items,label):
    ids=[x.get("id") for x in items]
    check(len(ids)==len(set(ids)),label+": IDs duplicados")
    return set(ids)
def file_ok(s):
    if not isinstance(s,str) or not s: return False
    p=(repo/s).resolve()
    try:p.relative_to(repo)
    except ValueError:return False
    return p.is_file() and p.stat().st_size>0
def evidence_ok(items):
    return bool(items) and all(isinstance(x,dict) and file_ok(x.get("path")) and x.get("candidate")==manifest.get("candidate") for x in items)
def review_ok(review):
    return isinstance(review,dict) and bool(review.get("reviewer")) and review.get("independent") is True and review.get("result")=="PASS" and evidence_ok(review.get("evidence",[]))
expected={f"{r}{i:02}" for r,n in [("B",14),("R",17),("O",17),("C",18)] for i in range(1,n+1)}|{f"S{i:02}" for i in range(8)}
check(repo.is_dir(),"Repo no accesible")
check(bool(manifest.get("candidate")),"Falta candidato")
check(manifest.get("candidate_local_only") is True,"Publicación fuera de alcance")
check(manifest.get("inventory_frozen") is True,"Denominador no congelado")
units=manifest.get("units",[])
check(expected<=unique(units,"Unidades"),"Faltan grupos obligatorios")
for u in units:
    id=u.get("id")
    check(u.get("status")=="ACCEPTED",f"{id}: unidad no aceptada")
    check(bool(u.get("source_refs")),f"{id}: falta fuente")
    check(bool(u.get("surfaces")),f"{id}: falta inventario interno")
    for s in u.get("surfaces",[]):
        check(isinstance(s,dict) and bool(s.get("id")) and s.get("status")=="ACCEPTED" and evidence_ok(s.get("evidence",[])),f"{id}: superficie no acreditada")
    if u.get("disposition")=="KEEP":
        check(bool(u.get("keep_reason")),f"{id}: falta justificación KEEP")
    else:
        check(u.get("disposition") in {"ADAPT","RECONSTRUCT_PRESENTATION","RECONSTRUCT_STRUCTURE","CREATE","MERGE","REMOVE"},f"{id}: disposición inválida")
        check(bool(u.get("changed_files")) and all(file_ok(p) for p in u.get("changed_files",[])),f"{id}: falta archivo cambiado (retiro documentar diff como evidencia y archivo consumidor)")
    check(evidence_ok(u.get("evidence",[])),f"{id}: evidencia ausente/inválida")
    check(review_ok(u.get("review")),f"{id}: falta revisión independiente")
    cs=u.get("criteria",[])
    check(unique(cs,id+" criterios")=={f"U{i:02}" for i in range(1,11)},f"{id}: U01–U10 incompletos")
    for c in cs:
        ok=(c.get("status")=="PASS" and evidence_ok(c.get("evidence",[]))) or (c.get("status")=="N/A" and bool(c.get("reason")) and review_ok(u.get("review")))
        check(ok,f"{id}/{c.get('id')}: no acreditado")
gs=manifest.get("gates",{})
expected_gates={"P":{f"P{i:02}" for i in range(1,17)},"G01":{f"G01.{i:02}" for i in range(1,29)},"G02":{f"G02.{r}{i:02}" for r,n in [("A",4),("B",5),("C",5),("D",5),("E",5)] for i in range(1,n+1)}}
for k,ids in expected_gates.items():
    entries=gs.get(k,[])
    check(unique(entries,k)==ids,f"{k}: denominador alterado")
    for c in entries:
        check(c.get("status")=="PASS" and evidence_ok(c.get("evidence",[])) and review_ok(c.get("review")),f"{c.get('id')}: no acreditado")
# Los gates históricos son locales. Si se descubre una obligación estrictamente remota, auditar y mantener pendiente;
# no convertir el PASS de estructura local en G01/G02 global. No hay excepción automática.
cross=manifest.get("cross_pov",[])
check({f"X{i:02}" for i in range(1,17)}<=unique(cross,"Cross-POV"),"Faltan escenarios cross")
for c in cross: check(c.get("status")=="PASS" and evidence_ok(c.get("evidence",[])),f"{c.get('id')}: cross pendiente")
check(not manifest.get("open_findings"),"Hallazgos abiertos")
roles={"Architect","EGM/ProductUX","QA/Performance","Acceptance"}
check(roles<={r.get("role") for r in manifest.get("reviews",[]) if review_ok(r)},"Revisiones independientes incompletas")
if errors:
    print("NOT_ACCEPTED —",len(errors),"incumplimientos estructurales")
    for e in errors:print("-",e)
    sys.exit(1)
print("STRUCTURAL_CHECK_PASS — requiere revisión semántica/visual y ratificación humana; NO autoriza push")
