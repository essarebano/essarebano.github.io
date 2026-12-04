# Custom 404 production verification

Pages deployed the approved commit `e8ccfd565e14ac290a76655f815221a13feb6616`. [Successful deployment](https://github.com/essarebano/essarebano.github.io/actions/runs/47264634900)

The live `/`, `/index.html`, `/desktop.html`, `/terminal.html` and `/404.css` returned HTTP 200. A nested missing URL returned HTTP 404 and kept the original address. The five successful responses and the 404 response matched the corresponding files in the [verified archive](https://github.com/essarebano/essarebano.github.io/releases/tag/pages-build-e8ccfd565e14ac290a76655f815221a13feb6616) byte for byte.

Chromium opened the launcher on all three entry routes. The standalone Terminal passed `help`, `clear` and `banner`. At 320 CSS pixels with JavaScript disabled, the missing-page heading and links fit the viewport. Each link showed a visible keyboard focus outline and opened its destination with Enter.

- [Desktop link focused](nested-404-keyboard-320px.png)
- [Terminal link focused](nested-404-terminal-focus-320px.png)
