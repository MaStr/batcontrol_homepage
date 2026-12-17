# batcontrol homepage

Static marketing site for [batcontrol](https://github.com/MaStr/batcontrol) – English (default, `/`)
and German (`/de/`). No build step, no backend: plain HTML, one CSS file, one small JS file.

```
site/
  index.html            EN homepage          de/index.html        DE homepage
  sponsor.html          EN sponsoring        de/sponsor.html      DE sponsoring
  imprint.html          EN imprint           de/impressum.html    DE Impressum (binding)
  privacy.html          EN privacy           de/datenschutz.html  DE Datenschutz (binding)
  404.html  llms.txt  robots.txt  sitemap.xml
  assets/css/site.css   visual language of the batcontrol dashboard
  assets/js/site.js     menu, hero replay, day chart, savings calculator (no storage, no requests)
  assets/fonts/         IBM Plex Mono + VT323, self-hosted (OFL)
  assets/img/           icons from frontend/public, dashboard + real-world chart, og.png
nginx.conf              static serving, security headers, anonymised access log, /healthz
Dockerfile              nginx-unprivileged, port 8080
docker-compose.yml      hardened run (read-only, no caps), bound to 127.0.0.1:8088
```

## Run

```sh
docker compose up -d --build        # -> http://127.0.0.1:8088
```

Reverse proxy: forward to `http://127.0.0.1:8088`, set `X-Forwarded-For`, terminate TLS and
send HSTS there. The container trusts `X-Forwarded-For` from private networks only and logs
truncated IPs (/24, /48).

Local preview without Docker: `python3 -m http.server -d site 8000`.

## Editing

- EN and DE pages are separate files – change both. Header/footer are duplicated per page.
- Every page links Imprint + Privacy in the header and footer (one click, required by § 5 DDG).
- Canonical / hreflang / sitemap / llms.txt use `https://batcontrol.software/` – change all if
  the domain differs (`grep -rl batcontrol.software site`).
- Open TODOs are marked `<!-- TODO -->` in the HTML.
- CSP is `script-src 'self'`: no inline scripts (JSON-LD blocks are data and are fine).
