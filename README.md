# Dato app

Prototipo de una red social de aprendizaje recreativo. Las personas anotan curiosidades, las clasifican por tema y construyen un mapa visual con el porcentaje de sus intereses.

## Qué incluye

- **Mi mapa:** perfil con anillo o burbujas proporcionales, lista de temas y cuaderno filtrable.
- **Índice de afinidad:** porcentaje de coincidencia entre tu mapa y el de otra persona.
- **Explorar:** feed de curiosidades con filtro por tema o por afinidad y botón para guardar en tu colección.
- **Nueva anotación:** formulario con disparadores, categoría, etiquetas y fuente, con vista previa de cómo cambia tu mapa.

## Tecnologías

HTML, CSS y JavaScript sin dependencias ni paso de compilación. Tipografías: Newsreader e Instrument Sans (Google Fonts).

## Estructura

    index.html
    css/styles.css
    js/data.js      datos de ejemplo
    js/app.js       lógica e interfaz

## Cómo usarlo

Abre `index.html` en el navegador, o usa la extensión Live Server en VS Code.

Lo que guardas queda en el `localStorage` de tu navegador. El botón "Reiniciar demo" lo borra.

## Notas

Las personas, cifras y curiosidades son datos de ejemplo. Verifica las curiosidades antes de usarlas como contenido real.
