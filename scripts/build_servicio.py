#!/usr/bin/env python3
"""Prepara el Cosmos como servicio: una carpeta y un zip listos para subir a un subdominio.

    python3 scripts/build_servicio.py --url https://cosmos.sangar.studio

Va solo lo necesario: la página de las islas como portada, el panel y la API. La biblioteca (data/, docs/,
public/assets/vault…) se queda fuera: cada persona empieza únicamente con su isla.

Con --biblioteca salen las ocho islas y van también las páginas de la biblioteca (biblioteca.html, components.html
y las guías). Las carpetas pesadas no van en el zip: hay que subirlas aparte una vez (PESADAS).
"""
import argparse, pathlib, shutil, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ['admin.css', 'cosmos.css', 'api/.htaccess', 'api/index.php', 'api/lib.php', 'api/admin.php', 'api/schema.sql', 'api/config.example.php', 'privacidad.php',
         'public/vendor/three/three.module.min.js', 'public/vendor/three/LICENSE', 'public/assets/logos/sangar-s-blanco.svg', 'public/assets/logos/sangar-s-negro.svg',
         *(f'public/assets/fonts/{n}.ttf' for n in ('StingerFit-Light', 'Raleway-Regular', 'Raleway-SemiBold', 'Raleway-Bold')),
         *(str(p.relative_to(ROOT)) for p in sorted((ROOT / 'cosmos').glob('*.js')))]

LIBRARY = ['app.js', 'components.html', 'components.css', 'components.js', 'shell.js', 'styles.css', 'public/assets/app.css',
           *(str(p.relative_to(ROOT)) for p in sorted((ROOT / 'docs').glob('*.md')))]
PESADAS = ['data', 'public/assets/vault', 'public/assets/cosmos']
LIBRARY_NOTE = """
Este paquete enseña las ocho islas y la biblioteca (biblioteca.html). Además de lo de arriba, el servidor necesita
estas carpetas del repositorio, que no van aquí por su peso: {heavy}
"""
# Algunos servidores prohíben los .md; las guías son públicas.
DOCS_RULES = """<FilesMatch "\\.md$">
  <IfModule mod_authz_core.c>
    Require all granted
  </IfModule>
  <IfModule !mod_authz_core.c>
    Order allow,deny
    Allow from all
  </IfModule>
</FilesMatch>
"""

README = """Sangar Cosmos: instalación

1. Crea el subdominio {host} en tu hosting, con su certificado (https).
2. Crea una base de datos MySQL nueva, con su propio usuario, e importa api/schema.sql en phpMyAdmin.
3. Copia api/config.example.php como api/config.php y rellena: base de datos, correo que firma, tu correo
   en «admins», un código de invitación de 8 caracteres o más y tus datos para la política de privacidad
   («titular» y «contacto» como mínimo).
4. Sube todo el contenido de esta carpeta a la carpeta del subdominio. Ojo con api/.htaccess: empieza por punto
   y algunos programas de FTP lo esconden.
5. Abre {url}, crea tu isla y confirma el correo.
6. Entra en {url}/admin.html y mira «Por atender».
7. Lee {url}/privacidad.php entera antes de invitar a nadie: es un borrador y respondes tú de lo que dice.

Para actualizar: sube los archivos nuevos encima. No borres api/config.php.
"""


def swap(text, pairs, name):
    for old, new, times in pairs:
        if text.count(old) != times:
            raise SystemExit(f'{name}: esperaba {times} de «{old[:60]}» y hay {text.count(old)}. Revisa el script.')
        text = text.replace(old, new)
    return text


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--url', default='https://cosmos.sangar.studio', help='dirección pública del servicio')
    ap.add_argument('--biblioteca', action='store_true', help='con las ocho islas y las páginas de la biblioteca')
    ap.add_argument('--out', help='carpeta de salida (se rehace entera)')
    a = ap.parse_args()
    a.out = a.out or ROOT / 'dist' / ('cosmos-biblioteca' if a.biblioteca else 'cosmos-servicio')
    url, out = a.url.rstrip('/'), pathlib.Path(a.out).resolve()
    if out.exists():
        if not (out / 'LEEME.txt').is_file():
            raise SystemExit(f'{out} existe y no la ha creado este script. Elige otra carpeta.')
        shutil.rmtree(out)

    for f in FILES + (LIBRARY if a.biblioteca else []):
        (out / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / f, out / f)

    # La página de las islas pasa a ser la portada.
    solo = [] if a.biblioteca else [('<html lang="es">', '<html lang="es" data-solo>', 1)]
    page = swap((ROOT / 'cosmos.html').read_text(), solo + [
        ('<title>Sangar Cosmos — La biblioteca en 3D</title>', '<title>Sangar Cosmos</title>\n  <meta name="description" content="Tu propia isla en 3D para guardar enlaces, notas e imágenes. Gratis.">', 1),
        ('<a class="mark" href="index.html" title="Volver a la biblioteca">', '<a class="mark" href="https://sangar.studio" title="Sangar Studio">', 1),
        ('alt="Volver a la biblioteca"', 'alt="Sangar Studio"', 1),
        ('aria-label="Islas de la biblioteca"', 'aria-label="Islas"', 1),
        ('aria-label="Buscar en la biblioteca"', 'aria-label="Buscar en la isla"', 1),
        ('Levantando las islas…', 'Levantando tu isla…', 1),
        (' <a href="index.html">Ir a la biblioteca</a>', '', 1),
        ("El Cosmos necesita el servidor local. Ejecuta <code>python3 server.py</code> y abre <code>localhost:3000/cosmos.html</code>.", 'El Cosmos no funciona abriendo el archivo: tiene que estar en un servidor.', 1),
    ], 'cosmos.html')
    (out / 'index.html').write_text(page)
    (out / 'admin.html').write_text(swap((ROOT / 'admin.html').read_text(), [('href="cosmos.html"', 'href="./"', 1)], 'admin.html'))

    def patch(name, pairs):
        (out / name).write_text(swap((out / name).read_text(), pairs, name))
    patch('cosmos/admin.js', [('`cosmos.html?isla=', '`./?isla=', 1), ("href: 'cosmos.html'", "href: './'", 1)])
    patch('privacidad.php', [('href="cosmos.html"', 'href="./"', 1)])
    patch('api/lib.php', [("'/cosmos.html#cuenta/'", "'/#cuenta/'", 1)])
    patch('api/index.php', [('"/cosmos.html\\n', '"/\\n', 1)])
    patch('api/config.example.php', [("'https://ejemplo.com/cosmos'", f"'{url}'", 1)])
    if a.biblioteca:
        # index.html ya es el Cosmos, así que la biblioteca pasa a biblioteca.html. Sin iconos de unpkg.com: shell.js trae los suyos.
        cdn = '<script src="https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js" async onload="window.SangarShell && window.SangarShell.renderIcons()"></script>'
        (out / 'biblioteca.html').write_text(swap((ROOT / 'index.html').read_text(), [('href="cosmos.html"', 'href="./"', 1), (cdn, '', 1)], 'index.html'))
        shutil.copyfile(ROOT / 'components.html', out / 'components.html')
        patch('components.html', [('href="index.html#', 'href="biblioteca.html#', (ROOT / 'components.html').read_text().count('index.html')), ('href="cosmos.html"', 'href="./"', 1), (cdn, '', 1)])
        patch('app.js', [("window.location.href = 'cosmos.html'", "window.location.href = './'", 1)])
        patch('cosmos/data.js', [("['index.html#", "['biblioteca.html#", 7)])
        patch('cosmos/main.js', [("href: 'index.html'", "href: 'biblioteca.html'", 1)])
        (out / 'docs/.htaccess').write_text(DOCS_RULES)
    (out / 'LEEME.txt').write_text(README.format(url=url, host=url.split('//')[-1]) + (LIBRARY_NOTE.format(heavy=', '.join(PESADAS)) if a.biblioteca else ''))

    left = [str(p.relative_to(out)) for p in out.rglob('*') if p.suffix in ('.html', '.js', '.php') and 'cosmos.html' in p.read_text() and p.name != 'three.module.min.js' and p.name not in ('data.js',)]
    print('Aún nombran cosmos.html (solo debería ser en comentarios):', left or 'ninguno')

    pack = out.with_suffix('.zip')
    with zipfile.ZipFile(pack, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(out.rglob('*')):
            if p.is_file():
                z.write(p, f'{out.name}/{p.relative_to(out)}')
    print(f'{pack}  {pack.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
