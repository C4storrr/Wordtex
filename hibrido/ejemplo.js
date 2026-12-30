// Guion de ejemplo del híbrido: bloques, maqueta y retro en un mismo video, con pantalla partida y recuadro.
window.GUION_EJEMPLOS = [
{
 "titulo": "El agua que se te va sin darte cuenta",
 "formato": "9:16",
 "motores": {
  "maqueta": {
   "mundos": {
    "valle": {
     "suelo": "pasto",
     "calles": [
      {
       "eje": "x",
       "en": 5.4
      }
     ],
     "piezas": [
      {
       "pieza": "colina",
       "x": -13,
       "y": -13,
       "radio": 8,
       "alto": 9,
       "nieve": true,
       "color": "#5a8f5c"
      },
      {
       "pieza": "colina",
       "x": 2,
       "y": -18,
       "radio": 8,
       "alto": 7,
       "color": "#4f8456"
      },
      {
       "pieza": "lago",
       "x": -9,
       "y": -1.5,
       "w": 5.4,
       "d": 4
      },
      {
       "pieza": "edificio",
       "x": -4.2,
       "y": -2.6,
       "w": 2.6,
       "d": 2,
       "h": 1.8,
       "pisos": 1,
       "color": "#e4ded2",
       "letrero": "PLANTA",
       "acento": "#2d6f9e",
       "frente": "y"
      },
      {
       "pieza": "cilindro",
       "x": -0.4,
       "y": -1.4,
       "radio": 0.8,
       "alto": 0.7,
       "color": "#5fa8c9"
      },
      {
       "pieza": "cilindro",
       "x": 3.4,
       "y": -1.4,
       "radio": 0.35,
       "alto": 3.4,
       "color": "#b9b2a6"
      },
      {
       "pieza": "cilindro",
       "x": 3.4,
       "y": -1.4,
       "z": 3.4,
       "radio": 1.2,
       "alto": 1.5,
       "color": "#c8553d"
      },
      {
       "pieza": "casa",
       "x": 6.6,
       "y": -2.4,
       "w": 2,
       "d": 2,
       "color": "#f4ecdc",
       "techo": "#a8493a",
       "frente": "y"
      },
      {
       "pieza": "casa",
       "x": 9.6,
       "y": -2.4,
       "w": 2,
       "d": 2,
       "color": "#d98e73",
       "techo": "#46656a",
       "frente": "y"
      }
     ],
     "zonas": [
      {
       "tipo": "bosque",
       "x": -16,
       "y": -8,
       "w": 30,
       "d": 4,
       "densidad": 0.4
      },
      {
       "tipo": "casas",
       "x": 6,
       "y": 8,
       "w": 14,
       "d": 8
      },
      {
       "tipo": "bosque",
       "x": -16,
       "y": 8,
       "w": 18,
       "d": 8,
       "densidad": 0.5
      }
     ],
     "trafico": [
      {
       "calle": 0,
       "n": 5,
       "vel": 2.2
      }
     ]
    }
   }
  },
  "bloques": {
   "reparto": {
    "tomas": {
     "nombre": "Tomás",
     "piel": "#c68a5e",
     "camisa": {
      "tipo": "camiseta",
      "color": "#3f7fd8"
     },
     "pantalon": "#2f3b52",
     "pelo": {
      "tipo": "flequillo",
      "color": "#2a1d16"
     }
    }
   }
  },
  "retro3d": {
   "consola": "ps2",
   "mundos": {
    "pista": {
     "suelo": "pasto",
     "hora": "tarde",
     "cielo": {
      "montanas": true
     },
     "calles": [
      {
       "eje": "x",
       "en": 0,
       "ancho": 14,
       "acera": 1
      }
     ],
     "piezas": [
      {
       "pieza": "meta",
       "x": 40,
       "y": 0,
       "giro": 90,
       "w": 16,
       "letrero": "META"
      },
      {
       "pieza": "neumaticos",
       "x": -60,
       "y": 9.5,
       "repite": {
        "n": 20,
        "paso": [
         6,
         0
        ]
       }
      },
      {
       "pieza": "neumaticos",
       "x": -60,
       "y": -9.5,
       "repite": {
        "n": 20,
        "paso": [
         6,
         0
        ]
       }
      },
      {
       "pieza": "farola",
       "x": -60,
       "y": -11,
       "repite": {
        "n": 8,
        "paso": [
         16,
         0
        ]
       }
      },
      {
       "pieza": "letrero",
       "x": -20,
       "y": -12,
       "letrero": "TURBO",
       "escala": 1.6
      }
     ],
     "zonas": [
      {
       "tipo": "pinar",
       "x": -90,
       "y": -50,
       "w": 190,
       "d": 34
      },
      {
       "tipo": "parque",
       "x": -90,
       "y": 16,
       "w": 190,
       "d": 20
      }
     ]
    }
   }
  }
 },
 "escenas": [
  {
   "motor": "bloques",
   "nombre": "Gancho",
   "mundo": {
    "tipo": "cuarto",
    "estilo": "cocina",
    "color": "#d9b26a"
   },
   "luz": "interior",
   "actores": [
    {
     "quien": "tomas",
     "en": [
      0,
      1.15
     ],
     "mira": 10,
     "cara": "sonrisa",
     "tiene": {
      "tipo": "vaso",
      "color": "#8fd0f0"
     }
    }
   ],
   "dice": [
    {
     "quien": "tomas",
     "di": "¿Yo? Yo casi no gasto agua.",
     "cara": "sonrisa"
    }
   ],
   "camara": {
    "plano": "medio",
    "a": "tomas",
    "mueve": "acerca"
   }
  },
  {
   "motor": "maqueta",
   "nombre": "La ducha",
   "corte": "papel",
   "mundo": "valle",
   "dice": "Hagamos la cuenta. Una ducha de diez minutos se lleva unos cien litros.",
   "camara": [
    {
     "vista": "perspectiva",
     "centro": [
      8,
      -2.4,
      1
     ],
     "ancho": 12,
     "giro": 20,
     "altura": 14,
     "movimiento": {
      "tipo": "orbita",
      "cuanto": 20
     }
    },
    {
     "desde": "@ducha-0.2",
     "vista": "perspectiva",
     "centro": [
      6.6,
      -2.4,
      1.4
     ],
     "ancho": 7,
     "giro": 32,
     "altura": 12,
     "movimiento": {
      "tipo": "acerca",
      "cuanto": 1.1
     }
    }
   ],
   "textos": [
    {
     "estilo": "etiqueta",
     "en": [
      6.6,
      -2.4,
      2.2
     ],
     "texto": "ducha: 100 litros",
     "desde": "@ducha"
    }
   ],
   "con": {
    "motor": "retro3d",
    "lugar": "abajo",
    "mundo": "pista",
    "actores": [
     {
      "id": "a",
      "pieza": "carreras",
      "color": "#f0b020",
      "numero": 7,
      "ruta": [
       [
        -60,
        2
       ],
       [
        60,
        2
       ]
      ],
      "vel": 8
     },
     {
      "id": "b",
      "pieza": "carreras",
      "color": "#3c68d0",
      "ruta": [
       [
        -64,
        -2
       ],
       [
        60,
        -2
       ]
      ],
      "vel": 7.6
     },
     {
      "id": "c",
      "pieza": "carreras",
      "color": "#d83c3c",
      "ruta": [
       [
        -68,
        3.4
       ],
       [
        60,
        3.4
       ]
      ],
      "vel": 7.9
     }
    ],
    "camara": [
     {
      "sigue": "a",
      "vista": "carrera",
      "ancho": 8.5
     },
     {
      "desde": 7,
      "sigue": "a",
      "vista": "perfil",
      "ancho": 9,
      "altura": 5
     }
    ],
    "hud": {
     "puesto": "1°"
    },
    "sonidos": [
     {
      "tipo": "acelera",
      "en": 0.2
     }
    ]
   }
  },
  {
   "motor": "maqueta",
   "nombre": "La cuenta",
   "mundo": "valle",
   "dice": "Lavarte los dientes con la llave abierta, unos diez más. Y cada descarga del inodoro, unos doce.",
   "camara": {
    "vista": "perspectiva",
    "centro": [
     0,
     2.6,
     1.5
    ],
    "ancho": 9.5,
    "giro": 14,
    "altura": 12,
    "movimiento": {
     "tipo": "acerca",
     "cuanto": 1.12
    }
   },
   "grafico": {
    "x": 0,
    "y": 2.6,
    "alto": 3,
    "ancho": 1,
    "hueco": 0.6,
    "sufijo": " L",
    "desde": 0.3,
    "datos": [
     {
      "nombre": "ducha",
      "valor": 100
     },
     {
      "nombre": "dientes",
      "valor": 10
     },
     {
      "nombre": "inodoro",
      "valor": 12
     }
    ]
   },
   "con": "sigue"
  },
  {
   "motor": "retro3d",
   "nombre": "Reserva",
   "corte": "pixel",
   "mundo": "pista",
   "dice": "Si tu día fuera un videojuego, el tanque ya estaría en reserva.",
   "actores": [
    {
     "id": "a",
     "pieza": "carreras",
     "color": "#f0b020",
     "numero": 7,
     "ruta": [
      [
       -30,
       2
      ],
      [
       0,
       2
      ],
      [
       10,
       2
      ]
     ],
     "vel": 6
    }
   ],
   "camara": {
    "sigue": "a",
    "vista": "perfil",
    "ancho": 9,
    "altura": 5
   },
   "hud": {
    "vuelta": "2/3",
    "puesto": "1°",
    "tiempo": 52.4
   },
   "textos": [
    {
     "estilo": "grito",
     "texto": "RESERVA",
     "desde": "@tanque"
    }
   ]
  },
  {
   "motor": "bloques",
   "nombre": "¿Cien?",
   "corte": "tele",
   "mundo": {
    "tipo": "cuarto",
    "estilo": "cocina",
    "color": "#d9b26a"
   },
   "luz": "interior",
   "actores": [
    {
     "quien": "tomas",
     "en": [
      0,
      1.15
     ],
     "mira": 0,
     "cara": "asombro"
    }
   ],
   "dice": [
    {
     "quien": "tomas",
     "di": "¿¡Cien litros en una sola ducha!?",
     "cara": "sorpresa"
    }
   ],
   "camara": {
    "plano": "cerca",
    "a": "tomas",
    "mueve": "acerca"
   }
  },
  {
   "motor": "maqueta",
   "nombre": "El truco",
   "corte": "zoom",
   "mundo": "valle",
   "hora": "tarde",
   "dice": "Cierra la llave mientras te enjabonas y ahorras decenas de litros cada día.",
   "camara": [
    {
     "vista": "aerea",
     "centro": [
      2,
      -1,
      0
     ],
     "ancho": 26,
     "giro": 20,
     "a": {
      "ancho": 32,
      "giro": 40
     }
    },
    {
     "desde": "@ahorras-0.2",
     "vista": "perspectiva",
     "centro": [
      8,
      -2.4,
      1
     ],
     "ancho": 15,
     "giro": -10,
     "altura": 16,
     "movimiento": {
      "tipo": "orbita",
      "cuanto": 18
     }
    }
   ],
   "con": {
    "motor": "bloques",
    "lugar": "recuadro",
    "esquina": "arriba-derecha",
    "mundo": {
     "tipo": "cuarto",
     "estilo": "cocina",
     "color": "#d9b26a"
    },
    "luz": "interior",
    "actores": [
     {
      "quien": "tomas",
      "en": [
       0,
       1.15
      ],
      "mira": 0,
      "cara": "risa",
      "accion": "festeja"
     }
    ],
    "planos": [
     {
      "plano": "medio",
      "a": "tomas"
     },
     {
      "desde": 4,
      "plano": "cerca",
      "a": "tomas"
     }
    ]
   }
  },
  {
   "motor": "maqueta",
   "nombre": "¿Y tú?",
   "mundo": "valle",
   "hora": "tarde",
   "dice": "¿Y tú, cuántos minutos te demoras en la ducha?",
   "camara": {
    "vista": "aerea",
    "centro": [
     2,
     -1,
     0
    ],
    "ancho": 32,
    "giro": 40,
    "a": {
     "ancho": 36,
     "giro": 55
    }
   },
   "textos": [
    {
     "estilo": "letras",
     "texto": "¿Y tú?",
     "desde": "@tú",
     "pos": [
      540,
      900
     ],
     "tam": 120
    }
   ],
   "con": "sigue"
  }
 ]
}
];
