#!/usr/bin/env python3
"""Prepara el Cosmos como servicio: una carpeta y un zip listos para subir a un subdominio.

    python3 scripts/build_servicio.py --url https://cosmos.sangar.studio

Va solo lo necesario: la página de las islas como portada, el panel y la API. La biblioteca (data/, docs/,
public/assets/vault…) se queda fuera: cada persona empieza únicamente con su isla.
"""
import argparse, pathlib, shutil, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = ['admin.css', 'cosmos.css', 'api/.htaccess', 'api/index.php', 'api/lib.php', 'api/admin.php', 'api/schema.sql', 'api/config.example.php', 'privacidad.php',
         'public/vendor/three/three.module.min.js', 'public/vendor/three/LICENSE', 'public/assets/logos/sangar-s-blanco.svg', 'public/assets/logos/sangar-s-negro.svg',
         *(f'public/assets/fonts/{n}.ttf' for n in ('StingerFit-Light', 'Raleway-Regular', 'Raleway-SemiBold', 'Raleway-Bold')),
         *(str(p.relative_to(ROOT)) for p in sorted((ROOT / 'cosmos').glob('*.js')))]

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
    ap.add_argument('--out', default=str(ROOT / 'dist' / 'cosmos-servicio'), help='carpeta de salida (se rehace entera)')
    a = ap.parse_args()
    url, out = a.url.rstrip('/'), pathlib.Path(a.out).resolve()
    if out.exists():
        if not (out / 'LEEME.txt').is_file():
            raise SystemExit(f'{out} existe y no la ha creado este script. Elige otra carpeta.')
        shutil.rmtree(out)

    for f in FILES:
        (out / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / f, out / f)

    # La página de las islas pasa a ser la portada.
    page = swap((ROOT / 'cosmos.html').read_text(), [
        ('<html lang="es">', '<html lang="es" data-solo>', 1),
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
    (out / 'LEEME.txt').write_text(README.format(url=url, host=url.split('//')[-1]))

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
