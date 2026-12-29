"""Copia episodios.json adentro de index.html, como respaldo para cuando la
pagina se abre sin servidor. Correlo despues de editar episodios.json:
    python actualizar.py
"""
import json, re, pathlib
aqui = pathlib.Path(__file__).parent
datos = json.loads((aqui / "episodios.json").read_text(encoding="utf-8"))
datos.pop("_ayuda", None)
txt = json.dumps(datos, ensure_ascii=False).replace("</", "<\\/")
html = (aqui / "index.html").read_text(encoding="utf-8")
nuevo, n = re.subn(r'(<script type="application/json" id="datos-respaldo">).*?(</script>)',
                   lambda m: m.group(1) + txt + m.group(2), html, flags=re.S)
if n != 1: raise SystemExit("No encontre el bloque datos-respaldo en index.html")
(aqui / "index.html").write_text(nuevo, encoding="utf-8", newline="\n")
print("Listo:", len(datos["episodios"]), "episodios y", len(datos["invitados"]), "invitados.")
