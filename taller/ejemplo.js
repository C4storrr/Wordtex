// Guion de ejemplo: todo lo que una IA tiene que escribir para esta animación.
window.GUION_EJEMPLO = {
  "titulo": "El globo prestado",
  "reparto": {
    "mika": {
      "cabeza": "huevo", "cuerpo": "campana", "piel": "#c98d62", "ropa": "#e0a526", "pantalon": "#3d5a80", "zapatos": "#8c2f2b",
      "pelo": { "estilo": "colas", "color": "#2d1c16" },
      "piezas": [{ "en": "cuerpo", "dibujo": [["curva", [-26, -64, 26, -64, 30, -50, 0, -44, -30, -50], "#c8443a"], ["poli", [8, -52, 24, -50, 22, -18, 10, -20], "#c8443a"]] }]
    },
    "tobi": {
      "cabeza": "caja", "cuerpo": "pera", "piel": "#f0c6a0", "ropa": "#3f8f7c", "pantalon": "#5b4636",
      "pelo": { "estilo": "puntas", "color": "#b5562b" },
      "piezas": [{ "en": "cuerpo", "dibujo": [["caja", -42, -30, 84, 10, "#f4e3b4", 2]] }]
    }
  },
  "objetos": {
    "globo": { "dibujo": [["linea", [0, 0, 6, -40, -4, -80, 0, -112], "#5a4a3c", 2], ["poli", [-7, -106, 7, -106, 0, -118], "#b3332c"], ["curva", [-14, -112, 14, -112, 44, -160, 30, -204, -30, -204, -44, -160], "#d8433a"], ["elipse", 13, -176, 6, 10, "#f19a8e"]] },
    "pajaro": { "dibujo": [["curva", [-30, 0, -10, -22, 22, -18, 34, -4, 14, 14, -14, 12], "#33658a"], ["poli", [32, -8, 58, -2, 32, 2], "#f0a429"], ["elipse", 20, -8, 5, 5, "#ffffff"], ["elipse", 22, -8, 2, 2, "#1c1512"], ["poli", [-6, -8, -30, -36, 10, -12], "#86bbd8"]] },
    "pum": { "dibujo": [["poli", [0, -80, 18, -30, 66, -50, 36, -8, 80, 20, 28, 22, 20, 74, -8, 30, -56, 58, -34, 10, -80, -10, -30, -24, -44, -68], "#f7c948"], ["poli", [0, -44, 12, -16, 40, -24, 20, -2, 42, 12, 14, 14, 8, 40, -6, 16, -30, 30, -18, 4, -42, -6, -16, -14], "#fff6e2"]] }
  },
  "escenas": [
    {
      "nombre": "El encuentro", "fondo": "parque", "camara": "auto",
      "carteles": [{ "t": 0.3, "dura": 2.4, "texto": "El globo prestado", "y": 120 }],
      "pistas": {
        "tobi": [
          { "x": 930, "mira": -1, "cara": "neutra", "pupilaY": 5, "en": 24 },
          { "vista": "lado", "cara": "sorpresa", "pupilaY": 0, "en": 14 },
          { "t": 4, "vista": "frente", "cara": "feliz", "haz": "habla", "di": "¡Qué globo! ¿Me lo prestas?", "gesto": 80 },
          { "haz": "celebra", "en": 12 },
          { "cara": "feliz", "brazo": 90, "pupilaX": 5, "en": 1 }
        ],
        "mika": [
          { "x": -110, "tiene": "globo", "brazo": 60, "cara": "feliz", "en": 3 },
          { "haz": "camina", "a": 430 },
          { "vista": "frente", "pupilaX": 4, "en": 6 },
          { "t": 7.6, "cara": "sospecha", "pupilaX": 7, "en": 14 },
          { "haz": "habla", "di": "Bueno… pero agárralo con cuidado.", "cara": "neutra" },
          { "cara": "feliz", "en": 8 }
        ]
      }
    },
    {
      "nombre": "Arriba", "fondo": "parque",
      "camara": [
        { "plano": "grupo", "de": ["mika", "tobi"] },
        { "t": 2.6, "plano": "general" },
        { "t": 5.3, "plano": "medio", "de": "mika" },
        { "t": 7.2, "plano": "general" },
        { "t": 8.6, "plano": "cara", "de": "tobi" },
        { "t": 9.7, "plano": "general" },
        { "t": 11.2, "plano": "medio", "de": "mika" },
        { "t": 13.2, "plano": "general" }
      ],
      "pistas": {
        "mika": [
          { "x": 470, "cara": "feliz", "pupilaX": 5, "en": 24 },
          { "t": 2.8, "cara": "sorpresa", "pupilaX": 6, "pupilaY": -4, "en": 8 },
          { "pupilaY": -9, "cabeza": -8, "en": 8 },
          { "t": 5.5, "cara": "enojo", "haz": "habla", "di": "¡Dije con cuidado!", "gesto": 110 },
          { "t": 8.2, "haz": "sobresalta" },
          { "t": 9.9, "cabeza": 0, "brazo": 14, "brazoAtras": 14, "pupilaY": 7, "cara": "sorpresa", "en": 14 },
          { "t": 11.4, "cara": "sospecha", "pupilaY": 4, "haz": "habla", "di": "Me debes un globo." }
        ],
        "tobi": [
          { "x": 840, "mira": -1, "tiene": "globo", "brazo": 150, "cara": "feliz", "en": 8 },
          { "haz": "celebra", "en": 18 },
          { "cara": "sorpresa", "pupilaY": 7, "en": 6 },
          { "haz": "flota", "cara": "susto", "a": 890, "alto": 165, "en": 34 },
          { "haz": "flota", "cara": "feliz", "boca": "dientes", "a": 900, "alto": 178, "en": 32 },
          { "tiene": null, "ojos": "grandes", "boca": "recta", "pupilaY": -6, "inclina": 0, "en": 8 },
          { "pupilaX": 0, "pupilaY": 0, "en": 6 },
          { "pupilaY": 9, "en": 4 },
          { "cara": "susto", "salto": 0, "llega": 3, "en": 3 },
          { "haz": "cae" },
          { "cara": "dormido", "en": 24 },
          { "t": 13.4, "cara": "llanto", "en": 12 }
        ],
        "pajaro": [
          { "x": -60, "y": 90, "capa": 2, "visible": false, "en": 74 },
          { "visible": true, "x": 780, "y": 96, "llega": 24, "en": 24 },
          { "x": 1400, "y": 60, "llega": 12, "en": 12 },
          { "visible": false }
        ],
        "pum": [
          { "x": 848, "y": 90, "capa": 3, "visible": false, "en": 98 },
          { "visible": true, "escala": 0.8, "en": 1 },
          { "escala": 1.5, "rot": 20, "en": 2 },
          { "visible": false }
        ]
      }
    }
  ]
};
