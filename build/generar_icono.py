"""Genera el icono de «notas asesoria» con Pillow.

Diseño: recibo blanco con borde inferior en zigzag y distintivo € ámbar
sobre fondo azul noche (el mismo tono de la cabecera del aviso). Pocas
formas para que siga siendo legible a 16×16 px.

Salidas:  build/icon.ico  build/icon.png (512)  logo.png (64, raíz del proyecto)
Ejecutar desde la carpeta build/:  python3 generar_icono.py
"""

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 1024

AZUL_ARRIBA = (44, 48, 84)     # azul noche, algo más vivo arriba
AZUL_ABAJO = (22, 24, 48)
PAPEL = (250, 251, 253, 255)
LINEA = (148, 158, 174, 255)
AMBAR = (245, 166, 35, 255)    # el ámbar del aviso (confirmación)


def _fondo():
    arriba = np.array(AZUL_ARRIBA, dtype=np.float64)
    abajo = np.array(AZUL_ABAJO, dtype=np.float64)
    t = np.linspace(0.0, 1.0, S)[:, None, None]
    franja = arriba * (1 - t) + abajo * t
    rgb = np.broadcast_to(franja, (S, S, 3)).astype(np.uint8)
    fondo = Image.fromarray(rgb, "RGB").convert("RGBA")
    mascara = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mascara).rounded_rectangle(
        (0, 0, S - 1, S - 1), radius=int(S * 0.225), fill=255)
    fondo.putalpha(mascara)
    return fondo


def _recibo():
    """Hoja de recibo: bordes laterales rectos, superior redondeado y
    borde inferior en zigzag (corte de ticket)."""
    dw, dh = 520, 660
    diente = 52
    rec = Image.new("RGBA", (dw, dh), (0, 0, 0, 0))
    d = ImageDraw.Draw(rec)
    cuerpo_alto = dh - diente
    d.rounded_rectangle((0, 0, dw - 1, cuerpo_alto + 40), radius=40, fill=PAPEL)
    # zigzag inferior
    puntos = [(0, cuerpo_alto)]
    n = 8
    paso = dw / n
    for i in range(n):
        puntos.append(((i + 0.5) * paso, cuerpo_alto + diente))
        puntos.append(((i + 1.0) * paso, cuerpo_alto))
    puntos += [(dw, cuerpo_alto - 60), (0, cuerpo_alto - 60)]
    d.polygon(puntos, fill=PAPEL)
    # líneas de texto
    x0, x1 = 84, dw - 84
    for i, (ancho, alto) in enumerate(
            [(0.55, 36), (1.0, 26), (1.0, 26), (0.72, 26)]):
        y = 120 + i * 96
        color = (90, 104, 126, 255) if i == 0 else LINEA
        d.rounded_rectangle((x0, y, x0 + (x1 - x0) * ancho, y + alto),
                            radius=alto // 2, fill=color)
    return rec


def _con_sombra(capa, desplaza=18, radio=22, alpha=95):
    sombra = Image.new("RGBA", capa.size, (0, 0, 0, 0))
    sombra.paste(Image.new("RGBA", capa.size, (8, 10, 24, alpha)),
                 mask=capa.getchannel("A"))
    sombra = sombra.filter(ImageFilter.GaussianBlur(radio))
    lienzo = Image.new("RGBA",
                       (capa.width + desplaza * 2, capa.height + desplaza * 2),
                       (0, 0, 0, 0))
    lienzo.alpha_composite(sombra, (desplaza, desplaza * 2))
    lienzo.alpha_composite(capa, (desplaza, desplaza))
    return lienzo


def _euro(diametro=340):
    """Distintivo circular ámbar con el símbolo €."""
    cap = Image.new("RGBA", (diametro, diametro), (0, 0, 0, 0))
    d = ImageDraw.Draw(cap)
    d.ellipse((0, 0, diametro - 1, diametro - 1), fill=AMBAR)
    fuente = None
    for ruta in ("/System/Library/Fonts/Supplemental/Arial Bold.ttf",
                 "/Library/Fonts/Arial Bold.ttf"):
        try:
            fuente = ImageFont.truetype(ruta, int(diametro * 0.62))
            break
        except OSError:
            pass
    if fuente is None:
        fuente = ImageFont.load_default()
    caja = d.textbbox((0, 0), "€", font=fuente)
    tw, th = caja[2] - caja[0], caja[3] - caja[1]
    d.text(((diametro - tw) / 2 - caja[0], (diametro - th) / 2 - caja[1]),
           "€", font=fuente, fill=(255, 255, 255, 255))
    return cap


def generar():
    img = _fondo()
    rec = _con_sombra(_recibo())
    img.alpha_composite(rec, ((S - rec.width) // 2 - 30,
                              (S - rec.height) // 2 - 16))
    euro = _con_sombra(_euro(), desplaza=12, radio=16, alpha=110)
    img.alpha_composite(euro, (S - euro.width - 130, S - euro.height - 150))

    img.resize((512, 512), Image.Resampling.LANCZOS).save("icon.png")
    img.save("icon.ico", sizes=[(256, 256), (128, 128), (64, 64),
                                (48, 48), (32, 32), (24, 24), (16, 16)])
    img.resize((64, 64), Image.Resampling.LANCZOS).save("../logo.png")
    print("Generados icon.ico, icon.png y ../logo.png")


if __name__ == "__main__":
    generar()
