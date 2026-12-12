"""Supplementary structural check. Never substitutes human/independent review.
Usage: python verify_final_review.py REVIEW_FINAL.json --repo <workspace>
Evidence records: {path, sha256, candidate}; inventory entries: {id,path,symbols,reviewer,independent,status,evidence}; findings closed with fix_evidence and revalidation_evidence. No code mutations.
"""
import argparse,json,pathlib,hashlib,sys,subprocess
ap=argparse.ArgumentParser();ap.add_argument('manifest');ap.add_argument('--repo',required=True);args=ap.parse_args()
m=json.loads(pathlib.Path(args.manifest).read_text(encoding='utf-8'));repo=pathlib.Path(args.repo).resolve();errors=[]
def need(ok,msg):
    if not ok:errors.append(msg)
def ev(xs):
    if not isinstance(xs,list) or not xs:return False
    for x in xs:
        if not isinstance(x,dict) or not isinstance(x.get('path'),str) or not x['path']:return False
        p=(repo/x['path']).resolve()
        if not p.is_relative_to(repo) or not p.is_file() or p.stat().st_size==0:return False
        if x.get('candidate')!=m.get('candidate') or x.get('sha256')!=hashlib.sha256(p.read_bytes()).hexdigest():return False
    return True
need(repo.is_dir(),'Repo inexistente');need(bool(m.get('candidate')),'Falta candidato')
if repo.is_dir() and m.get('candidate'):
    try:
        head=subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip()
        need(head==m['candidate'],'Candidato no coincide con HEAD')
        tracked=subprocess.check_output(['git','-C',str(repo),'status','--porcelain','--untracked-files=no'],text=True).splitlines()
        need(not tracked,'Hay cambios trackeados posteriores al candidato; consolidar o justificar fuera de este control')
    except (OSError,subprocess.CalledProcessError):need(False,'No se pudo verificar Git')
need(m.get('publication')=='NOT_AUTHORIZED','Publicación no retenida')
for key,n,prefix in [('criteria',10,'A'),('release_readiness',6,'L')]:
    a=m.get(key,[]);ids=[x.get('id') for x in a];need(len(ids)==n and set(ids)=={f'{prefix}{i:02}' for i in range(1,n+1)},key+': denominador incorrecto')
    for x in a:
        need(x.get('status')=='PASS' and ev(x.get('evidence')),str(x.get('id'))+': pendiente')
        if key=='criteria':need(bool(x.get('reviewer')) and x.get('independent') is True,str(x.get('id'))+': falta revisión independiente')
inv=m.get('scope_inventory',[]);ids=[x.get('id') for x in inv];need(bool(inv) and len(set(ids))==len(ids) and all(ids),'Inventario vacío o IDs duplicados')
for x in inv:need(bool(x.get('path')) and bool(x.get('symbols')) and bool(x.get('reviewer')) and x.get('independent') is True and x.get('status')=='PASS' and ev(x.get('evidence')),str(x.get('id'))+': inventario no acreditado')
for x in m.get('findings',[]):need(x.get('status')=='CLOSED_REVALIDATED' and ev(x.get('fix_evidence')) and ev(x.get('revalidation_evidence')) and bool(x.get('reviewer')),str(x.get('id'))+': hallazgo abierto')
if errors:
    print('NOT_ACCEPTED —',len(errors),'incumplimientos estructurales');print('\n'.join('- '+s for s in errors));sys.exit(1)
print('STRUCTURAL_REVIEW_CHECK_PASS — requiere revisar cobertura y contenido, no autoriza push')
