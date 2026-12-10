# Semilla Mía · punto de venta

Plataforma de Semilla Mía para vender, controlar existencias, hacer cortes de caja y ver reportes.
Next.js 16 + Supabase, publicada en Vercel, con una contraseña compartida.

## Secciones
- **Inicio**: ventas de hoy y del mes, recuperación de la inversión, productos por reabastecer, ventas por lugar.
- **Vender**: toca los productos, elige lugar o cliente, forma de pago, descuento, efectivo recibido y vuelto.
- **Ventas**: historial con filtros (fechas, lugar, producto, pago, estado), ticket imprimible, anular venta y descarga CSV.
- **Cortes de caja**: abrir con fondo inicial y cerrar contando el efectivo; muestra la diferencia.
- **Productos**: crear y editar precio, costo, stock mínimo; activar o desactivar.
- **Existencias**: inventario al costo y a precio de venta, registrar compras y ajustes.
- **Movimientos**: cada entrada y salida de producto.
- **Reportes**: por lugar, producto, día y forma de pago, con ganancia y margen.

## Puesta en marcha
1. **Supabase** → New project. En *SQL Editor* ejecuta `supabase/schema.sql` y después `supabase/seed.sql` (una sola vez: carga los 14 productos del primer pedido y las 54 ventas anotadas).
2. En *Project Settings → API* copia la **Project URL** y la llave **service_role**.
3. **Vercel** → Add New → Project → importa este repositorio. En *Environment Variables* agrega:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `APP_PASSWORD` (la contraseña para entrar)
   - `AUTH_SECRET` (un texto largo al azar, 32 caracteres o más)
4. Deploy. Si quieres un dominio propio, agrégalo en *Settings → Domains*.

## Seguridad
- La llave `service_role` solo vive en el servidor de Vercel; el navegador nunca la ve.
- Las tablas tienen RLS activo sin políticas: la llave pública de Supabase no puede leer ni escribir nada.
- La sesión es una cookie firmada que dura 30 días. Para sacar a todos, cambia `AUTH_SECRET` en Vercel y vuelve a publicar.

## En tu computadora
```bash
cp .env.example .env.local   # y llena los valores
npm install
npm run dev
```
