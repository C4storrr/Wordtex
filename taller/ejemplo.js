// Guiones de ejemplo: todo lo que una IA tiene que escribir para estas animaciones.
window.GUION_EJEMPLOS = [
  {
    "titulo": "El paraguas",
    "formato": "vertical",
    "reparto": {
      "lina": {
        "cabeza": "huevo",
        "piel": "#c98d62",
        "pelo": {"estilo": "mono", "color": "#2d1c16"},
        "prenda": "ruana",
        "ropa": "#c8553d",
        "ropa2": "#f2c765",
        "pantalon": "#33415c",
        "accesorios": ["aretes"],
        "pestanas": true,
        "rubor": true
      },
      "felix": {"nombre": "Félix", "animal": "zorro", "prenda": "camisa", "ropa": "#3f8f7c", "pantalon": "#5b4636", "subtitulo": "#ffb066"}
    },
    "escenas": [
      {
        "nombre": "Sol",
        "fondo": "bogota",
        "piezas": [{"pieza": "sol", "x": 900, "y": -70, "prof": 0.05}],
        "pasos": [
          {
            "camara": "general",
            "cartel": {"texto": "El paraguas", "estilo": "letras", "dura": 2.2},
            "lina": {"haz": "entra", "por": "izquierda", "tieneAtras": "paraguas", "brazoAtras": 72, "tieneRot": -38, "cara": "feliz"},
            "felix": {"cara": "feliz", "pupilaX": 5, "suelto": true}
          },
          {
            "felix": [{"cara": "sorpresa", "emote": "pregunta", "en": 8}, {"emote": null, "cara": "feliz", "en": 1}],
            "lina": {"vista": "frente", "en": 4}
          },
          {
            "camara": {"plano": "medio", "de": "felix", "empuje": 0.05},
            "felix": {"haz": "habla", "di": "¿Un paraguas? ¡Pero si hace un sol increíble!", "gesto": 95, "mano": "abierta"}
          },
          {
            "camara": {"plano": "cara", "de": "lina", "empuje": 0.06},
            "lina": {"haz": "habla", "di": "Félix… esto es Bogotá.", "cara": "aburrido"},
            "felix": {"cara": "burla", "en": 2}
          },
          {"camara": "general", "lina": {"haz": "habla", "di": "Espera tres segundos.", "cara": "orgullo"}, "felix": {"haz": "rie", "suelto": true}},
          {"cartel": {"texto": "3", "tam": 150, "dura": 0.7}, "lina": {"pupilaY": -6, "en": 9}},
          {"cartel": {"texto": "2", "tam": 150, "dura": 0.7}, "felix": {"cara": "sospecha", "pupilaY": -7, "en": 9}},
          {"cartel": {"texto": "1", "tam": 150, "dura": 0.7}, "felix": {"cara": "sorpresa", "pupilaY": -9, "en": 9}}
        ]
      },
      {
        "nombre": "Aguacero",
        "fondo": "bogota",
        "corte": "rasgado",
        "clima": "lluvia",
        "luz": "lluvia",
        "piezas": [
          {"pieza": "nube", "x": 520, "y": -60, "escala": 2.4, "color": "#8f9ba3", "prof": 0.3},
          {"pieza": "nube", "x": 840, "y": -130, "escala": 2.1, "color": "#7d8a93", "prof": 0.4}
        ],
        "pasos": [
          {
            "camara": "general",
            "suena": "golpe",
            "lina": {"x": 490, "mira": 1, "tiene": "paraguas", "brazo": 168, "cara": "orgullo", "en": 16},
            "felix": {"x": 790, "ojos": "grandes", "boca": "recta", "cabezaY": 4, "emote": "gota", "en": 16}
          },
          {
            "camara": {"plano": "cara", "de": "felix", "empuje": 0.12},
            "felix": [{"emote": null, "ojos": "cerrados", "en": 6}, {"ojos": "abiertos", "pupilaX": 7, "en": 10}]
          },
          {"camara": {"plano": "medio", "de": "felix"}, "felix": {"haz": "habla", "di": "¿Me haces un campito?", "cara": "llanto"}},
          {"camara": {"plano": "medio", "de": "lina", "empuje": 0.05}, "lina": {"haz": "habla", "di": "Claro. Cinco mil pesos.", "cara": "orgullo"}},
          {"camara": "general", "felix": {"haz": "sobresalta", "emote": "exclama"}, "lina": {"cara": "risa", "en": 4}},
          {"felix": [{"emote": null, "cara": "aburrido", "tiene": "dinero", "brazo": 80, "en": 12}], "lina": {"cara": "feliz", "en": 4}},
          {"lina": [{"haz": "asiente"}, {"brazo": 168, "en": 1}], "felix": {"haz": "camina", "a": 665, "tiene": null}},
          {
            "camara": {"plano": "grupo", "empuje": 0.05},
            "cartel": {"texto": "En Bogotá, siempre paraguas", "estilo": "cinta", "tam": 40, "dura": 2.6},
            "felix": [{"vista": "frente", "cara": "feliz", "mira": -1, "en": 16}, {"ojos": "alegres", "en": 16}],
            "lina": [{"en": 12}, {"ojos": "alegres", "en": 14}]
          }
        ]
      }
    ]
  },
  {
    "titulo": "La moneda de cada día",
    "formato": "vertical",
    "reparto": {
      "abuela": {
        "cabeza": "redonda",
        "cuerpo": "pera",
        "piel": "#e0a878",
        "pelo": {"estilo": "mono", "color": "#d9d4cc"},
        "prenda": "sueter",
        "ropa": "#7a4fb0",
        "pantalon": "#4a3a5c",
        "accesorios": ["gafas", "collar"],
        "rubor": true
      },
      "nico": {
        "cabeza": "caja",
        "cuerpo": "flaco",
        "piel": "#c98d62",
        "pelo": {"estilo": "puntas", "color": "#2b2320"},
        "prenda": "deportiva",
        "ropa": "#e0733a",
        "manga": "corta",
        "talla": 0.82
      }
    },
    "objetos": {
      "cochinito": {
        "dibujo": [
          ["caja", -26, -10, 10, 14, "#d98a86", 3],
          ["caja", 14, -10, 10, 14, "#d98a86", 3],
          ["elipse", 0, -32, 42, 30, "#f0a9a4"],
          ["poli", [-30, -54, -34, -74, -14, -60], "#d98a86"],
          ["elipse", 40, -30, 10, 12, "#e08a86"],
          ["elipse", 22, -40, 3.4, 3.8, "#2a1712"],
          ["caja", -12, -63, 22, 5, "#8f4a48", 2],
          ["linea", [-41, -34, -52, -42, -48, -50], "#d98a86", 4]
        ]
      }
    },
    "escenas": [
      {
        "nombre": "La pregunta",
        "fondo": "cuarto",
        "pasos": [
          {
            "camara": "general",
            "cartel": {"texto": "La moneda de cada día", "estilo": "letras", "tam": 70, "dura": 1.8},
            "dice": "Nico quería una bicicleta.",
            "nico": [{"cara": "feliz", "emote": "corazon", "en": 18}, {"emote": null, "en": 1}],
            "abuela": {"cara": "feliz", "en": 6}
          },
          {
            "camara": {"plano": "medio", "de": "nico", "empuje": 0.05},
            "nico": {"haz": "habla", "di": "Abuela, nunca voy a juntar la plata.", "cara": "triste"}
          },
          {
            "camara": {"plano": "medio", "de": "abuela", "empuje": 0.05},
            "abuela": {"haz": "habla", "di": "Con una moneda al día, sí.", "cara": "orgullo", "tiene": "moneda", "brazo": 92}
          }
        ]
      },
      {
        "nombre": "Las cuentas",
        "fondo": {"base": "liso", "color": "#f2c98b"},
        "corte": "papel",
        "pasos": [
          {
            "camara": [{"x": 640, "y": 420, "zoom": 1}],
            "cartel": {"texto": "Mil pesos al día", "dura": 3.2},
            "dice": "Mil pesos cada día, en el cochinito.",
            "cochinito": [
              {"x": 640, "y": 620, "escala": 3, "en": 12},
              {"escala": 3.2, "en": 2},
              {"escala": 3, "en": 10},
              {"rot": -4, "en": 3},
              {"rot": 0, "en": 1}
            ],
            "moneda": [{"x": 640, "y": 260, "escala": 2, "en": 6}, {"haz": "mueve", "y1": 440, "en": 6, "suave": false}, {"visible": false}]
          },
          {
            "cartel": {"estilo": "numero", "a": 30000, "antes": "$ ", "cuenta": 1.4},
            "dice": "En un mes, treinta mil.",
            "suena": "brillo",
            "cochinito": [{"escala": 3.3, "en": 1}, {"escala": 3.15, "en": 12}]
          },
          {
            "cartel": {"estilo": "numero", "de": 30000, "a": 365000, "antes": "$ ", "cuenta": 1.8},
            "dice": "Y en un año, trescientos sesenta y cinco mil.",
            "cochinito": [{"escala": 3.7, "en": 1}, {"escala": 3.5, "en": 10}, {"rot": 5, "en": 2}, {"rot": -5, "en": 2}, {"rot": 0, "en": 2}]
          }
        ]
      },
      {
        "nombre": "Un año después",
        "fondo": "parque",
        "corte": "circulo",
        "clima": "confeti",
        "pasos": [
          {
            "camara": "general",
            "cartel": {"texto": "Un año después", "estilo": "cinta", "dura": 2},
            "abuela": {"x": 470, "cara": "feliz", "en": 10},
            "bicicleta": {"x": 800, "y": 622, "escala": 1.5, "capa": 1},
            "nico": {"x": 780, "mira": -1, "cara": "feliz", "haz": "celebra"}
          },
          {"camara": {"plano": "medio", "de": "nico"}, "nico": {"haz": "habla", "di": "¡Abuela, funcionó!", "cara": "feliz", "gesto": 130}},
          {
            "camara": {"plano": "grupo", "de": ["abuela", "nico"], "empuje": 0.06},
            "abuela": [{"haz": "habla", "di": "Moneda a moneda, mijo.", "cara": "orgullo"}, {"haz": "rie"}],
            "nico": {"haz": "baila", "suelto": true}
          }
        ]
      }
    ]
  },
  {
    "titulo": "El globo prestado",
    "reparto": {
      "mika": {
        "cabeza": "huevo",
        "cuerpo": "campana",
        "piel": "#c98d62",
        "ropa": "#e0a526",
        "pantalon": "#3d5a80",
        "zapatos": "#8c2f2b",
        "pelo": {"estilo": "colas", "color": "#2d1c16"},
        "piezas": [
          {
            "en": "cuerpo",
            "dibujo": [["curva", [-26, -64, 26, -64, 30, -50, 0, -44, -30, -50], "#c8443a"], ["poli", [8, -52, 24, -50, 22, -18, 10, -20], "#c8443a"]]
          }
        ]
      },
      "tobi": {
        "cabeza": "caja",
        "cuerpo": "pera",
        "piel": "#f0c6a0",
        "ropa": "#3f8f7c",
        "pantalon": "#5b4636",
        "pelo": {"estilo": "puntas", "color": "#b5562b"},
        "piezas": [{"en": "cuerpo", "dibujo": [["caja", -42, -30, 84, 10, "#f4e3b4", 2]]}]
      }
    },
    "objetos": {
      "globo": {
        "dibujo": [
          ["linea", [0, 0, 6, -40, -4, -80, 0, -112], "#5a4a3c", 2],
          ["poli", [-7, -106, 7, -106, 0, -118], "#b3332c"],
          ["curva", [-14, -112, 14, -112, 44, -160, 30, -204, -30, -204, -44, -160], "#d8433a"],
          ["elipse", 13, -176, 6, 10, "#f19a8e"]
        ]
      },
      "pajaro": {
        "dibujo": [
          ["curva", [-30, 0, -10, -22, 22, -18, 34, -4, 14, 14, -14, 12], "#33658a"],
          ["poli", [32, -8, 58, -2, 32, 2], "#f0a429"],
          ["elipse", 20, -8, 5, 5, "#ffffff"],
          ["elipse", 22, -8, 2, 2, "#1c1512"],
          ["poli", [-6, -8, -30, -36, 10, -12], "#86bbd8"]
        ]
      },
      "pum": {
        "dibujo": [
          ["poli", [0, -80, 18, -30, 66, -50, 36, -8, 80, 20, 28, 22, 20, 74, -8, 30, -56, 58, -34, 10, -80, -10, -30, -24, -44, -68], "#f7c948"],
          ["poli", [0, -44, 12, -16, 40, -24, 20, -2, 42, 12, 14, 14, 8, 40, -6, 16, -30, 30, -18, 4, -42, -6, -16, -14], "#fff6e2"]
        ]
      }
    },
    "escenas": [
      {
        "nombre": "El encuentro",
        "fondo": "parque",
        "camara": "auto",
        "carteles": [{"t": 0.3, "dura": 2.4, "texto": "El globo prestado", "y": 120}],
        "pistas": {
          "tobi": [
            {"x": 930, "mira": -1, "cara": "neutra", "pupilaY": 5, "en": 24},
            {"vista": "lado", "cara": "sorpresa", "pupilaY": 0, "en": 14},
            {"t": 4, "vista": "frente", "cara": "feliz", "haz": "habla", "di": "¡Qué globo! ¿Me lo prestas?", "gesto": 80},
            {"haz": "celebra", "en": 12},
            {"cara": "feliz", "brazo": 90, "pupilaX": 5, "en": 1}
          ],
          "mika": [
            {"x": -110, "tiene": "globo", "brazo": 60, "cara": "feliz", "en": 3},
            {"haz": "camina", "a": 430},
            {"vista": "frente", "pupilaX": 4, "en": 6},
            {"t": 7.6, "cara": "sospecha", "pupilaX": 7, "en": 14},
            {"haz": "habla", "di": "Bueno… pero agárralo con cuidado.", "cara": "neutra"},
            {"cara": "feliz", "en": 8}
          ]
        }
      },
      {
        "nombre": "Arriba",
        "fondo": "parque",
        "camara": [
          {"plano": "grupo", "de": ["mika", "tobi"]},
          {"t": 2.6, "plano": "general"},
          {"t": 5.3, "plano": "medio", "de": "mika"},
          {"t": 7.2, "plano": "general"},
          {"t": 8.6, "plano": "cara", "de": "tobi"},
          {"t": 9.7, "plano": "general"},
          {"t": 11.2, "plano": "medio", "de": "mika"},
          {"t": 13.2, "plano": "general"}
        ],
        "pistas": {
          "mika": [
            {"x": 470, "cara": "feliz", "pupilaX": 5, "en": 24},
            {"t": 2.8, "cara": "sorpresa", "pupilaX": 6, "pupilaY": -4, "en": 8},
            {"pupilaY": -9, "cabeza": -8, "en": 8},
            {"t": 5.5, "cara": "enojo", "haz": "habla", "di": "¡Dije con cuidado!", "gesto": 110},
            {"t": 8.2, "haz": "sobresalta"},
            {"t": 9.9, "cabeza": 0, "brazo": 14, "brazoAtras": 14, "pupilaY": 7, "cara": "sorpresa", "en": 14},
            {"t": 11.4, "cara": "sospecha", "pupilaY": 4, "haz": "habla", "di": "Me debes un globo."}
          ],
          "tobi": [
            {"x": 840, "mira": -1, "tiene": "globo", "brazo": 150, "cara": "feliz", "en": 8},
            {"haz": "celebra", "en": 18},
            {"cara": "sorpresa", "pupilaY": 7, "en": 6},
            {"haz": "flota", "cara": "susto", "a": 890, "alto": 165, "en": 34},
            {"haz": "flota", "cara": "feliz", "boca": "dientes", "a": 900, "alto": 178, "en": 32},
            {"tiene": null, "ojos": "grandes", "boca": "recta", "pupilaY": -6, "inclina": 0, "en": 8},
            {"pupilaX": 0, "pupilaY": 0, "en": 6},
            {"pupilaY": 9, "en": 4},
            {"cara": "susto", "salto": 0, "llega": 3, "en": 3},
            {"haz": "cae"},
            {"cara": "dormido", "en": 24},
            {"t": 13.4, "cara": "llanto", "en": 12}
          ],
          "pajaro": [
            {"x": -60, "y": 90, "capa": 2, "visible": false, "en": 74},
            {"visible": true, "x": 780, "y": 96, "llega": 24, "en": 24},
            {"x": 1400, "y": 60, "llega": 12, "en": 12},
            {"visible": false}
          ],
          "pum": [
            {"x": 848, "y": 90, "capa": 3, "visible": false, "en": 98},
            {"visible": true, "escala": 0.8, "en": 1},
            {"escala": 1.5, "rot": 20, "en": 2},
            {"visible": false}
          ]
        }
      }
    ]
  }
];
