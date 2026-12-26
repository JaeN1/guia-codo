# Guía de codo

Rutina guiada de ejercicios para el dolor de codo y antebrazo: codo de tenista, codo de golfista y sobrecargas de extensores y flexores. Una pantalla (tablet, portátil o tele) muestra el brazo en 3D, marca el ritmo y cuenta repeticiones. El móvil, sujeto al dorso de la mano, mide el movimiento con el acelerómetro.

Es una web estática, sin cuentas ni compilación. Necesita HTTPS para que el navegador deje usar el sensor.

## Localizador de dolor

La pestaña «¿Dónde duele?» parte de siete puntos del brazo, descarta señales de alerta y propone pruebas de tocar y mover para orientar sobre el músculo más probable. Después carga en la guía los ejercicios indicados. Cuando el resultado apunta a un nervio o a una articulación, no propone ejercicios y recomienda consultar. La regla está en `zonas.js`, con sus fuentes.

## Uso

1. Abre la página en la pantalla guía.
2. Escanea el QR con el móvil, o pulsa «Móvil sensor» y escribe el código.
3. Activa el sensor y calibra con dos gestos.

Sin móvil también funciona: las repeticiones se cuentan por tiempo.

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `index.html` | Interfaz y estilos |
| `app.js` | Pantalla guía, móvil sensor, registros y gráficas |
| `sala.js` | Conexión entre dispositivos (WebRTC con PeerJS) |
| `ejercicios.js` | Ejercicios agrupados por zona, con su postura en 3D |
| `zonas.js` | Zonas, pruebas, resultados y fuentes del localizador |
| `dolor.js` | Pantalla del localizador |
| `logic.js` | Ángulo del sensor, motor de la sesión y regla de carga |
| `arm.js` | Brazo en 3D (three.js) |
| `track.js` | Pista de ritmo con tu bola |
| `lib/` | three.js r128, PeerJS 1.5.5 y qrcode-generator 1.4.4, todos con licencia MIT |

## Datos

Los registros se guardan solo en el navegador de la pantalla guía. Para enlazar los dos dispositivos se usa el servidor público de PeerJS. Después los datos del movimiento van de un dispositivo a otro o, si la red lo impide, cifrados a través de un servidor intermedio.

## Probar en local

`python3 -m http.server` y abre `http://localhost:8000`. En local el sensor del móvil no funciona, porque hace falta HTTPS.

## Aviso

Acompaña al trabajo con un fisioterapeuta, no lo sustituye ni diagnostica. Las dosis de las fases con movimiento siguen la [guía HANDI del RACGP](https://www.racgp.org.au/clinical-resources/clinical-guidelines/handi/a-z/p/physiotherapy-for-tennis-elbow). La regla para subir o bajar la carga es orientativa.
