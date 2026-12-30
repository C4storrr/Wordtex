// Cine 3D · ejemplos. Cada uno es un guion completo: se abre en el editor y se puede cambiar a mano.
window.GUION_EJEMPLOS = [
{
 "titulo": "La carta",
 "formato": "16:9",
 "bandas": 2.39,
 "musica": {
  "tema": "misterio",
  "vol": 0.2
 },
 "voz": {
  "proveedor": "pocket",
  "narrador": "alba"
 },
 "reparto": {
  "lucia": {
   "nombre": "Lucía",
   "estilo": "realista",
   "silueta": "curva",
   "pelo": "coleta",
   "colorPelo": "#2a1c16",
   "ropa": "chaqueta",
   "color": "#6b3a2e",
   "color2": "#e8e0d0",
   "pantalon": "#2a2e38",
   "voz": {
    "id": "alba"
   }
  },
  "tomas": {
   "nombre": "Tomás",
   "estilo": "realista",
   "pelo": "corto",
   "colorPelo": "#1e1a18",
   "ropa": "abrigo",
   "color": "#3c4048",
   "pantalon": "#1e2024",
   "voz": {
    "id": "giovanni"
   }
  }
 },
 "mundos": {
  "calle": {
   "suelo": "asfalto",
   "hora": "noche_azul",
   "niebla": {
    "color": "#0c1018",
    "de": 18,
    "a": 60
   },
   "piezas": [
    {
     "pieza": "bloque_pisos",
     "x": 0,
     "y": -11
    },
    {
     "pieza": "edificio",
     "x": -13,
     "y": -12,
     "color": "#4a4640"
    },
    {
     "pieza": "edificio",
     "x": 13,
     "y": -12,
     "color": "#3e4248"
    },
    {
     "pieza": "poste_luz",
     "x": -6,
     "y": -3.5
    },
    {
     "pieza": "poste_luz",
     "x": 6,
     "y": -3.5
    },
    {
     "pieza": "arbol_frondoso",
     "x": 9.5,
     "y": -5
    },
    {
     "pieza": "paradero",
     "x": -9.5,
     "y": -4.5
    },
    {
     "pieza": "auto",
     "x": 3.5,
     "y": -3.4,
     "giro": 0,
     "color": "#5a2a24"
    },
    {
     "pieza": "poste_luz",
     "x": 0,
     "y": -3.5
    },
    {
     "pieza": "escaparate",
     "x": -1.5,
     "y": -6.6,
     "letrero": "FARMACIA",
     "luz": 0.8
    }
   ],
   "luces": [
    {
     "x": -6,
     "y": -3.2,
     "z": 5,
     "color": "#ffab5c",
     "radio": 10,
     "fuerza": 1.1
    },
    {
     "x": 6,
     "y": -3.2,
     "z": 5,
     "color": "#ffab5c",
     "radio": 10,
     "fuerza": 1.1
    },
    {
     "x": 0,
     "y": -3.2,
     "z": 5,
     "color": "#ffab5c",
     "radio": 10,
     "fuerza": 1.1
    },
    {
     "x": -1.5,
     "y": -5.4,
     "z": 1.6,
     "color": "#bfe8ff",
     "radio": 5,
     "fuerza": 0.9
    }
   ]
  },
  "salon": {
   "suelo": "nada",
   "hora": "noche",
   "mapa": {
    "pared": "papel_rayas",
    "color": "#b8a68c",
    "suelo": "parquet",
    "colorSuelo": "#8a6a4a",
    "techo": "yeso",
    "colorTecho": "#d8d0c4",
    "celda": 1.2,
    "alto": 2.7,
    "planta": [
     "##########",
     "#........#",
     "#........#",
     "#........#",
     "#........#",
     "#........#",
     "####.#####"
    ]
   },
   "piezas": [
    {
     "pieza": "sofa",
     "x": -2.8,
     "y": -2.3,
     "giro": 90,
     "color": "#4a5a52"
    },
    {
     "pieza": "alfombra",
     "x": -1.6,
     "y": -0.9,
     "color": "#7a3c30"
    },
    {
     "pieza": "mesa_madera",
     "x": 2.4,
     "y": 1.3,
     "id": "mesa"
    },
    {
     "pieza": "lampara_mesa",
     "x": -4.3,
     "y": -2.5
    },
    {
     "pieza": "estante",
     "x": -4.4,
     "y": 0.4,
     "giro": 0
    },
    {
     "pieza": "ventana_noche",
     "x": 2.6,
     "y": -2.95
    },
    {
     "pieza": "cortinas",
     "x": 2.6,
     "y": -2.85
    },
    {
     "pieza": "cuadro",
     "x": -1.4,
     "y": -2.95
    },
    {
     "pieza": "revista",
     "sobre": "mesa",
     "x": -0.15,
     "y": 0.0,
     "giro": 15
    },
    {
     "pieza": "taza",
     "sobre": "mesa",
     "x": 0.25,
     "y": 0.15
    }
   ],
   "luces": [
    {
     "x": -4.2,
     "y": -2.3,
     "z": 1.3,
     "color": "#ffb066",
     "radio": 5,
     "fuerza": 1.2
    },
    {
     "x": 2.4,
     "y": 1.0,
     "z": 2.5,
     "color": "#ffdcae",
     "radio": 4.5,
     "fuerza": 1.0
    },
    {
     "x": 2.6,
     "y": -2.4,
     "z": 1.7,
     "color": "#7f9cff",
     "radio": 3.5,
     "fuerza": 0.6
    },
    {
     "x": 0.4,
     "y": 2.4,
     "z": 2.2,
     "color": "#c8b8a8",
     "radio": 5,
     "fuerza": 0.45
    }
   ]
  }
 },
 "escenas": [
  {
   "nombre": "Establecimiento",
   "mundo": "calle",
   "dur": 4.2,
   "fundido": "entra",
   "camara": {
    "ojo": [
     0,
     16,
     9
    ],
    "mira": [
     0,
     -9,
     6
    ],
    "mm": 28,
    "mueve": {
     "tipo": "grua_baja",
     "cuanto": 5
    }
   }
  },
  {
   "nombre": "Llega Tomás",
   "mundo": "salon",
   "corte": "encadenado",
   "camara": {
    "ojo": [
     3.9,
     -2.1,
     1.6
    ],
    "mira": [
     -0.6,
     3.4,
     1.5
    ],
    "mm": 28,
    "paneo": 27,
    "estilo": "steadicam"
   },
   "actores": [
    {
     "id": "tomas",
     "ruta": [
      [
       -0.6,
       3.6
      ],
      [
       -0.2,
       1.4
      ],
      [
       1.4,
       -0.4
      ]
     ],
     "vel": 1.0
    },
    {
     "id": "lucia",
     "x": -0.6,
     "y": -0.4,
     "giro": 0,
     "accion": "quieto"
    }
   ],
   "dice": [
    {
     "quien": "tomas",
     "texto": "Llegó esto. No tiene remitente."
    }
   ],
   "cola": 0.6
  },
  {
   "nombre": "Conversación",
   "mundo": "salon",
   "eje": [
    "lucia",
    "tomas"
   ],
   "camara": "cobertura",
   "actores": [
    {
     "id": "lucia",
     "x": -0.6,
     "y": -0.4,
     "giro": 0,
     "accion": "quieto"
    },
    {
     "id": "tomas",
     "x": 1.4,
     "y": -0.4,
     "giro": 180,
     "accion": "quieto"
    }
   ],
   "dice": [
    {
     "quien": "lucia",
     "texto": "Es la letra de mi padre."
    },
    {
     "quien": "tomas",
     "texto": "Tu padre lleva diez años sin escribir."
    },
    {
     "quien": "lucia",
     "texto": "Entonces alguien sabe dónde vivimos."
    }
   ],
   "cola": 0.5
  },
  {
   "nombre": "La carta",
   "mundo": "salon",
   "dur": 3.4,
   "camara": {
    "ojo": [
     3.1,
     1.95,
     0.95
    ],
    "mira": [
     2.3,
     1.33,
     0.66
    ],
    "mm": 50,
    "foco": 0.95,
    "a": {
     "desde": 1.1,
     "hasta": 2.4,
     "foco": "lucia",
     "mira": [
      -0.6,
      -0.4,
      1.25
     ]
    },
    "cruza": true
   },
   "sonidos": [
    {
     "tipo": "latido",
     "en": 0.6
    }
   ],
   "eje": [
    "lucia",
    "tomas"
   ],
   "actores": [
    {
     "id": "lucia",
     "x": -0.6,
     "y": -0.4,
     "giro": 0,
     "accion": "quieto"
    },
    {
     "id": "tomas",
     "x": 1.4,
     "y": -0.4,
     "giro": 180
    }
   ]
  },
  {
   "nombre": "Lucía",
   "mundo": "salon",
   "eje": [
    "lucia",
    "tomas"
   ],
   "camara": {
    "toma": {
     "tipo": "primer_plano",
     "de": "lucia"
    },
    "estilo": "mano",
    "mueve": {
     "tipo": "empuje",
     "cuanto": 0.5
    }
   },
   "actores": [
    {
     "id": "lucia",
     "x": -0.6,
     "y": -0.4,
     "giro": 0,
     "accion": "quieto"
    },
    {
     "id": "tomas",
     "x": 1.4,
     "y": -0.4,
     "giro": 180,
     "accion": "quieto"
    }
   ],
   "dice": [
    {
     "quien": "lucia",
     "texto": "Apaga la luz, Tomás."
    }
   ],
   "cola": 1.0
  },
  {
   "nombre": "Afuera",
   "mundo": "calle",
   "dur": 4.0,
   "corte": "fundido_negro",
   "fundido": "sale",
   "camara": {
    "ojo": [
     -7,
     3.4,
     1.5
    ],
    "mira": [
     -7,
     -2.5,
     1.4
    ],
    "mm": 35,
    "mueve": {
     "tipo": "travelling",
     "cuanto": 5.5
    }
   },
   "actores": [
    {
     "id": "tomas",
     "ruta": [
      [
       -8.6,
       -1.5
      ],
      [
       2,
       -1.5
      ]
     ],
     "vel": 1.3
    }
   ]
  }
 ],
 "acabado": {
  "base": "cine",
  "exposicion": 1.1
 }
}
];
