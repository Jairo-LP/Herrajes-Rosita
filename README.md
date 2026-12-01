# Herrajes Rosita

Catálogo digital de Herrajes Rosita: accesorios para cocina, clósets y muebles, tiraderas y herrajes.

## Estructura

- `index.html` — página principal (Nosotros y Catálogo).
- `styles.css` — estilos del sitio.
- `script.js` — catálogo, filtros, carruseles, chatbot y horario de atención.
- `data/products.json` — datos de los productos (nombre, categoría, nota e imagen).
- `imgcat/` e `ImgSucursales/` — imágenes de productos y sucursales.
- `admin/` — panel privado para actualizar precios e imágenes.

## Uso local

Sirve el proyecto desde un servidor web (el catálogo se carga con `fetch`, por lo que abrir `index.html` como archivo no funciona):

```bash
npx serve .
```

Luego abre `http://localhost:3000`.

## Panel de administración

El panel vive en `admin/`. Las credenciales se definen en `admin/config.php`
(usuario y hash bcrypt de la contraseña). Por seguridad:

- No publiques la carpeta `admin/` en un repositorio público.
- Cambia la contraseña periódicamente generando un nuevo hash bcrypt.
- El panel incluye protección CSRF y bloqueo temporal tras varios intentos fallidos.

## Productos sin precio

Por decisión del proyecto, el catálogo público muestra los productos sin precios.
Los precios se gestionan internamente desde el panel y se cotizan en sucursal.
