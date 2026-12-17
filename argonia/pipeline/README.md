# Pipeline de la serie animada Argonia

Remotion (React a vídeo) + Piper (voz de España) + ffmpeg. Todo gratis.

- `remotion/src/index.tsx`: composición del episodio 1 (plantilla de escenas: mapa, bosque, diálogo, muelle, viento, amanecer, título).
- `remotion/public/l/`: capas y sprites (arquero, Aguja, capitán, jabalí, dianas).
- `serie/argart.py`, `sprites2.py`, `sprites3.py`: dibujo de los sprites con cairo.
- `serie/audio2.py`: narración con Piper (es_ES davefx), música sintética y mezcla. Genera `timeline.json` y `mix.wav`.
- Render: `npx remotion render src/index.tsx Ep1 out.mp4 --gl=angle --browser-executable=/usr/bin/google-chrome --concurrency=1 --crf=20` (con concurrency 2 salen fotogramas corruptos).
- `scan.py`: detecta fotogramas rotos.
No incluye el texto de la novela ni la portada.
