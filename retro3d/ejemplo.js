// Guiones de ejemplo: todo lo que una IA tiene que escribir para estos videos.
window.GUION_EJEMPLOS = [
  {
    "titulo": "La partida que dejaste",
    "formato": "9:16",
    "consola": {"resolucion": 270, "tele": 0.3},
    "musica": {"tema": "pueblo", "vol": 0.45},
    "reparto": {
      "nino": {"edad": "nino", "pelo": "corto", "colorPelo": "#5a3420", "ropa": "rayas", "color": "#d8483c", "pantalon": "#3a4a78"},
      "adulto": {"pelo": "corto", "colorPelo": "#5a3420", "barba": true, "ropa": "sudadera", "color": "#d8483c", "pantalon": "#3a4a78"},
      "ilan": {"nombre": "Ilán", "pelo": "puas", "colorPelo": "#e8b440", "ropa": "tunica", "color": "#2c8c78", "pantalon": "#4a3a30", "capa": "#b83830", "ojos": "#2c8c78"},
      "huesos": {"nombre": "Don Huesos", "raza": "esqueleto", "sombrero": "sombrero", "colorSombrero": "#6a4a8c"}
    },
    "mundos": {
      "cuarto98": {
        "suelo": "nada", "hora": "interior",
        "piezas": [
          {"pieza": "cuarto", "w": 6, "d": 5, "h": 2.9, "color": "#8fb0d8", "acento": "#c89868"},
          {"pieza": "alfombra", "x": -0.3, "y": 0.2, "w": 2.6, "d": 2, "color": "#4a6ab8"},
          {"pieza": "tele", "x": -2.35, "y": 0.2, "giro": -90},
          {"pieza": "consola", "x": -1.45, "y": 0.2, "giro": -90},
          {"pieza": "cama", "x": 1.9, "y": -1.3, "color": "#d8a040"},
          {"pieza": "afiche", "x": -0.5, "y": -2.45, "letrero": "ILÁN", "fondoLetrero": "#7a3aa8"},
          {"pieza": "estante", "x": -1.9, "y": -2.2}, {"pieza": "ventana", "x": 0.75, "y": -2.45},
          {"pieza": "lampara", "x": 2.5, "y": 0.6}
        ],
        "luces": [{"x": -1.6, "y": 0.2, "z": 1, "color": "#80b8ff", "radio": 3.4, "fuerza": 1.1, "titila": 0.6}]
      },
      "cuarto26": {
        "suelo": "nada", "hora": "penumbra",
        "piezas": [
          {"pieza": "cuarto", "w": 6, "d": 5, "h": 2.9, "color": "#b8b4ac", "acento": "#a89484"},
          {"pieza": "tele", "x": -2.35, "y": 0.2, "giro": -90},
          {"pieza": "consola", "x": -1.45, "y": 0.2, "giro": -90},
          {"pieza": "caja", "x": 0.9, "y": -0.5, "escala": 0.7}, {"pieza": "caja", "x": 2.2, "y": -1.9}, {"pieza": "caja", "x": 2.15, "y": -1.9, "z": 1, "escala": 0.7, "giro": 20},
          {"pieza": "ventana", "x": -0.4, "y": -2.45}, {"pieza": "lampara", "x": 2.5, "y": 0.4}
        ],
        "luces": [{"x": -1.5, "y": 0.2, "z": 1, "color": "#80b8ff", "radio": 4, "fuerza": 1.4, "titila": 0.6}]
      },
      "claro": {
        "suelo": "pasto", "cielo": {"montanas": true, "estrellas": 1},
        "piezas": [
          {"pieza": "fogata", "x": 0, "y": 0, "id": "fuego"}, {"pieza": "tronco", "x": -1.5, "y": -0.5, "w": 1.6, "giro": 70}, {"pieza": "tronco", "x": 1.6, "y": -0.5, "w": 1.6, "giro": 110},
          {"pieza": "guardado", "x": 0.2, "y": -4.2, "color": "#50c8ff", "id": "punto"}, {"pieza": "ruinas", "x": -6, "y": -7}, {"pieza": "castillo", "x": 10, "y": -38}, {"pieza": "roca", "x": 3.6, "y": -2.6}
        ],
        "zonas": [{"tipo": "bosque", "x": -24, "y": -26, "w": 48, "d": 15, "densidad": 0.8}, {"tipo": "pradera", "x": -12, "y": -10, "w": 24, "d": 18, "densidad": 0.35}]
      }
    },
    "escenas": [
      {
        "nombre": "Guardar", "mundo": "cuarto98", "dice": "En mil novecientos noventa y ocho guardaste la partida.",
        "camara": {"centro": [-0.9, 0.2, 0.75], "ancho": 3.3, "giro": 22, "altura": 12},
        "textos": [{"estilo": "guardar", "texto": "GUARDAR PARTIDA", "elige": 3}]
      },
      {
        "nombre": "Ya vuelvo", "mundo": "cuarto98", "corte": "pixel", "dice": "Dijiste: ya vuelvo, voy a comer. Y no volviste nunca.",
        "actores": [
          {"id": "nino", "x": -0.35, "y": 0.2, "giro": 180, "accion": [[0, "juega"], ["@vuelvo", "quieto"]], "ruta": [[-0.35, 0.2], [0.4, 1.1], [3.6, 1.5]], "desde": "@voy", "vel": 1.6, "tieneI": "control", "suelta": "@vuelvo"}
        ],
        "camara": [{"centro": [-0.9, 0.2, 0.75], "ancho": 4, "giro": 40, "altura": 14}, {"desde": "@Y", "centro": [-2, 0.2, 0.75], "ancho": 3.6, "giro": 66, "altura": 9, "movimiento": "acerca"}],
        "textos": [{"estilo": "lugar", "texto": "1998", "sub": "un martes", "hasta": 2.4}], "fundido": "sale"
      },
      {
        "nombre": "Espera", "mundo": "claro", "hora": "tarde", "dice": "Así que el héroe se sentó a esperarte.",
        "actores": [{"id": "ilan", "x": -1.15, "y": -0.35, "giro": 30, "accion": "sienta", "cara": "feliz"}],
        "camara": {"centro": [-0.3, -0.3, 0.9], "ancho": 5.2, "giro": 18, "altura": 8, "movimiento": "acerca"},
        "fundido": "entra", "musica": {"tema": "triste", "vol": 0.6}
      },
      {
        "nombre": "Inviernos", "mundo": "claro", "hora": {"de": "dia", "a": "noche"}, "clima": "nieve", "filtro": "frio", "dice": "Pasó un invierno. Pasaron veintiocho.",
        "actores": [{"id": "ilan", "x": -1.15, "y": -0.35, "giro": 30, "accion": [[0, "sienta"]], "cara": [[0, "normal"], ["@Pasaron", "triste"]]}],
        "camara": {"centro": [0, -0.6, 1.1], "ancho": 8.5, "giro": -14, "altura": 14, "movimiento": {"tipo": "orbita", "cuanto": 34}},
        "textos": [{"estilo": "numero", "de": 1998, "a": 2026, "texto": "", "desde": 0.2, "dur": 2.6, "tam": 9, "pos": "arriba"}]
      },
      {
        "nombre": "Amigos", "mundo": "claro", "hora": "noche", "dice": "Tanto esperó, que se hizo amigo de los monstruos.",
        "actores": [
          {"id": "ilan", "x": -0.75, "y": 1.35, "giro": 70, "accion": "baila", "cara": "feliz"}, {"id": "huesos", "x": 0.75, "y": 1.35, "giro": 110, "accion": "baila_robot"},
          {"pieza": "slime", "x": -1.1, "y": -1.5, "accion": "salta"}, {"pieza": "slime", "x": 1.1, "y": -1.6, "accion": "salta", "color": "#e86a9c", "desde": 0.3}, {"pieza": "murcielago", "ruta": [[-3, -2.4, 2.3], [3, -2.4, 2.6]], "vel": 1.4}
        ],
        "efectos": [{"tipo": "notas", "en": "huesos", "desde": 0.6}], "camara": {"centro": [0, 0.6, 1.15], "ancho": 6, "giro": -8, "altura": 10, "movimiento": {"tipo": "orbita", "cuanto": 16}}, "musica": {"tema": "fiesta", "vol": 0.55}
      },
      {
        "nombre": "La duda", "mundo": "claro", "hora": "noche", "camara": "dialogo",
        "dice": [{"quien": "huesos", "texto": "¿Y si ya no vuelve?"}, {"quien": "ilan", "texto": "Claro que vuelve. Solo fue a comer.", "cara": "feliz"}],
        "actores": [{"id": "ilan", "x": -1.15, "y": -0.35, "giro": 30, "accion": "sienta", "mira": "huesos"}, {"id": "huesos", "x": 1.25, "y": -0.35, "giro": 150, "accion": "sienta", "mira": "ilan"}],
        "musica": {"tema": "triste", "vol": 0.5}
      },
      {
        "nombre": "La caja", "mundo": "cuarto26", "corte": "fundido", "dice": "Hasta que una noche, alguien abrió una caja vieja.",
        "actores": [{"id": "adulto", "ruta": [[-1.4, -1.5], [0.9, -1.4]], "vel": 1.5, "giro": 90, "accion": [[0, "quieto"], ["@abrió", "recoge"], ["@vieja", "muestra"]], "tiene": "disco", "toma": "@caja", "cara": [[0, "normal"], ["@caja", "feliz"]]}],
        "efectos": [{"tipo": "brillo", "en": "adulto", "desde": "@vieja"}], "camara": [{"centro": [0.5, -1, 1.05], "ancho": 4.6, "giro": 14, "altura": 8}, {"desde": "@caja-0.1", "sigue": "adulto", "plano": "medio", "giro": -16, "altura": 4, "movimiento": "acerca"}],
        "musica": {"tema": "misterio", "vol": 0.5}
      },
      {
        "nombre": "Continuar", "mundo": "cuarto26", "dice": "Y la consola todavía encendía.", "cola": 0.9,
        "actores": [{"id": "adulto", "x": -0.35, "y": 0.2, "giro": 180, "accion": "juega", "tieneI": "control", "cara": "susto"}],
        "camara": {"centro": [-1.3, 0.2, 0.85], "ancho": 4.4, "giro": 46, "altura": 13, "movimiento": {"tipo": "acerca", "cuanto": 1.2}}, "sonidos": [{"tipo": "arranque", "en": 0, "vol": 0.7}],
        "textos": [{"estilo": "menu", "texto": "¿Continuar?", "opciones": ["Nueva partida", "Continuar"], "elige": 1, "desde": "@todavía", "pos": [540, 560]}]
      },
      {
        "nombre": "Volviste", "mundo": "claro", "cola": 0.6, "hora": "amanecer", "corte": "blanco",
        "dice": [{"quien": "ilan", "texto": "¡Volviste!", "cara": "feliz"}, {"quien": "huesos", "texto": "¡Yo sabía!"}],
        "actores": [{"id": "ilan", "x": -0.55, "y": 1.3, "giro": 90, "accion": [[0, "celebra"], ["#2", "rie"]], "mira": "camara"}, {"id": "huesos", "x": 0.6, "y": 1, "giro": 95, "accion": [[0, "sorpresa"], ["#2", "victoria"]]}],
        "efectos": [{"tipo": "confeti", "en": [0, 1]}], "camara": {"centro": [0, 1, 1.15], "ancho": 4.6, "giro": 4, "altura": 3, "mano": 0.4, "movimiento": "acerca"}, "musica": {"tema": "victoria", "vol": 0.55}
      },
      {
        "nombre": "El dragón", "mundo": "claro", "hora": "tarde", "corte": "batalla", "dice": "El dragón también te estaba esperando.", "cola": 0.5,
        "actores": [
          {"id": "ilan", "x": 0, "y": 2.6, "giro": -90, "accion": "guardia", "tiene": "espada"}, {"id": "huesos", "x": 1.5, "y": 3, "giro": -95, "accion": "guardia", "tiene": "escudo"},
          {"id": "jefe", "pieza": "dragon", "x": 0.3, "y": -5.5, "giro": 90, "talla": 1.4, "accion": [[0, "quieto"], ["@estaba", "ataca"]], "entra": "cae"}
        ],
        "hud": {"nombre": "ILÁN", "corazones": 5, "maxCorazones": 5, "jefe": {"nombre": "EL DRAGÓN PACIENTE", "vida": [[0, 0], [0.5, 100]]}},
        "efectos": [{"tipo": "polvo", "en": "jefe", "desde": 0.45, "tam": 2.5}, {"tipo": "corazones", "en": "jefe", "desde": "@esperando", "tam": 2.2}],
        "camara": {"centro": [0.4, -1, 2], "ancho": 11, "giro": 10, "altura": 7, "golpe": [0.45], "movimiento": "acerca"}, "musica": {"tema": "batalla", "vol": 0.5}
      },
      {
        "nombre": "Pregunta", "mundo": "claro", "hora": "noche", "corte": "iris", "dice": "¿Y tú? ¿Quién te sigue esperando en una partida vieja?", "cola": 0.8,
        "actores": [{"id": "ilan", "x": -1.15, "y": -0.35, "giro": 60, "accion": [[0, "sienta"]], "mira": "camara", "cara": "feliz"}, {"id": "huesos", "x": 1.25, "y": -0.35, "giro": 120, "accion": "sienta", "mira": "camara"}, {"id": "jefe", "pieza": "dragon", "x": 0.2, "y": -5, "giro": 90, "talla": 1.3, "accion": "duerme"}, {"pieza": "slime", "x": 0.5, "y": 1.2, "talla": 0.7}],
        "camara": {"centro": [0, -0.6, 1.3], "ancho": 6.6, "giro": 0, "altura": 9, "movimiento": {"tipo": "aleja", "cuanto": 1.25}}, "clima": "luciernagas",
        "textos": [{"estilo": "pulsa", "texto": "PULSA CONTINUAR", "desde": "@partida", "pos": [540, 470]}], "musica": {"tema": "pueblo", "vol": 0.6}, "fundido": "sale"
      }
    ]
  },
  {
    "titulo": "La gasolinera de las tres",
    "formato": "9:16",
    "consola": {"resolucion": 270, "tele": 0.5, "temblor": 1.2},
    "musica": {"tema": "terror", "vol": 0.7},
    "reparto": {"vega": {"nombre": "Vega", "silueta": "curva", "pelo": "coleta", "colorPelo": "#2a1c18", "ropa": "chaqueta", "color": "#c8502c", "sombrero": "gorra", "colorSombrero": "#c8502c"}, "el": {"nombre": "???", "raza": "maniqui", "ropa": "traje", "color": "#14161c", "pantalon": "#14161c"}},
    "mundos": {
      "ruta": {
        "suelo": "pasto", "color": "#56684a", "hora": "terror", "niebla": {"color": "#141826", "de": 6, "a": 30},
        "calles": [{"eje": "x", "en": 9, "ancho": 7}],
        "piezas": [{"pieza": "gasolinera", "x": 0, "y": 0}, {"pieza": "tienda", "x": 0, "y": -9, "letrero": "ABIERTO 24H", "toldo": "#8c2c2c"}, {"pieza": "farola", "x": -8, "y": 5}, {"pieza": "expendedora", "x": 5.2, "y": -5.2}, {"pieza": "poste", "x": 10, "y": 4.6}, {"pieza": "basura", "x": -4.8, "y": -5.2}],
        "zonas": [{"tipo": "pinar", "x": -30, "y": -32, "w": 60, "d": 16}, {"tipo": "pinar", "x": -30, "y": 15, "w": 60, "d": 12}]
      },
      "caja": {"suelo": "nada", "hora": "penumbra", "piezas": [{"pieza": "cuarto", "w": 7, "d": 6, "color": "#9aa89c", "textura": "azulejo", "suelo": "baldosa", "acento": "#a8a8a0"}, {"pieza": "mesa", "x": 0, "y": 0.2, "w": 2.6}, {"pieza": "estante", "x": -2.2, "y": -2.6}, {"pieza": "estante", "x": -1, "y": -2.6}, {"pieza": "nevera", "x": 2.6, "y": -2.5}, {"pieza": "reloj", "x": 0.7, "y": -2.9}, {"pieza": "puerta", "x": 3.4, "y": 1, "giro": 90}], "luces": [{"x": 0, "y": 0, "z": 2.6, "color": "#d8f0c8", "radio": 6, "fuerza": 1.1, "titila": 2}]}
    },
    "escenas": [
      {"nombre": "Turno", "mundo": "ruta", "dice": "Trabajo de noche en una gasolinera. Solo hay dos reglas.", "actores": [{"id": "vega", "ruta": [[-2, 4], [0.6, -4]], "vel": 1.2}], "camara": [{"centro": [0, -1, 2.2], "ancho": 15, "giro": 28, "altura": 12, "movimiento": "acerca"}, {"desde": "@Solo", "sigue": "vega", "plano": "entero", "vista": "tercera"}], "textos": [{"estilo": "lugar", "texto": "2:51 A. M.", "sub": "kilómetro 40", "hasta": 2.6}]},
      {"nombre": "Regla uno", "mundo": "caja", "corte": "fundido", "dice": "Una: a las tres, apaga las luces.", "actores": [{"id": "vega", "x": 0, "y": -0.8, "accion": [[0, "espera"], ["@tres", "busca"]]}], "camara": {"centro": [0, -0.6, 1.25], "ancho": 3.2, "giro": -16, "altura": 6, "movimiento": "acerca"}, "sonidos": [{"tipo": "estatica", "en": 0.3, "vol": 0.4}]},
      {"nombre": "Regla dos", "mundo": "ruta", "dice": "Dos: si llega un carro sin conductor, no salgas.", "actores": [{"id": "carro", "pieza": "auto", "color": "#2c2e38", "ruta": [[-26, 10.6], [-9, 10.6], [-3.5, 5.6], [0, 5.2]], "vel": 8, "curva": "frena"}], "camara": [{"centro": [-5, 6, 1], "ancho": 13, "giro": -24, "altura": 8}, {"desde": "@conductor", "sigue": "carro", "ancho": 5, "giro": -60, "altura": 6, "movimiento": "acerca"}]},
      {"nombre": "Anoche", "mundo": "caja", "dice": "Anoche llegó. Y yo no salí.", "actores": [{"id": "vega", "x": 0, "y": -0.8, "accion": [[0, "miedo"]], "cara": "susto"}], "camara": {"centro": [0, -0.8, 1.5], "plano": "medio", "giro": 14, "altura": 2, "mano": 0.8, "movimiento": "acerca"}, "sonidos": [{"tipo": "latido", "en": 0.2}, {"tipo": "latido", "en": 1.2}, {"tipo": "latido", "en": 2.1}]},
      {"nombre": "Detrás", "mundo": "caja", "dice": "Pero el conductor ya estaba adentro.", "cola": 1.2, "actores": [{"id": "vega", "x": 0, "y": -0.6, "accion": "miedo", "cara": "susto"}, {"id": "el", "x": 0.55, "y": -2, "aparece": "@conductor", "accion": "quieto"}], "camara": [{"centro": [0.2, -0.8, 1.5], "plano": "medio", "giro": 6, "altura": 2}, {"desde": "@adentro", "centro": [0.55, -2, 1.62], "plano": "detalle", "giro": 4, "altura": 0, "movimiento": "acerca", "golpe": [0]}], "sonidos": [{"tipo": "susto", "en": "@adentro"}], "filtro": "frio", "textos": [{"estilo": "fin", "texto": "FIN DEL TURNO", "desde": "@adentro.fin+0.3"}]}
    ]
  },
  {
    "titulo": "Copa Turbo",
    "formato": "16:9",
    "musica": {"tema": "carrera", "vol": 0.8},
    "reparto": {"rayo": {"nombre": "Rayo", "ropa": "tactico", "color": "#e8b020", "sombrero": "casco", "colorSombrero": "#e8b020"}},
    "mundos": {"pista": {"suelo": "pasto", "hora": "tarde", "cielo": {"montanas": true}, "calles": [{"eje": "x", "en": 0, "ancho": 14, "acera": 1}], "piezas": [{"pieza": "meta", "x": 40, "y": 0, "giro": 90, "w": 16, "letrero": "META"}, {"pieza": "neumaticos", "x": -60, "y": 9.5, "repite": {"n": 20, "paso": [6, 0]}}, {"pieza": "neumaticos", "x": -60, "y": -9.5, "repite": {"n": 20, "paso": [6, 0]}}, {"pieza": "farola", "x": -60, "y": -11, "repite": {"n": 8, "paso": [16, 0]}}, {"pieza": "letrero", "x": -20, "y": -12, "letrero": "TURBO", "escala": 1.6}], "zonas": [{"tipo": "pinar", "x": -90, "y": -50, "w": 190, "d": 34}, {"tipo": "parque", "x": -90, "y": 16, "w": 190, "d": 20}]}},
    "escenas": [
      {"nombre": "Título", "mundo": "pista", "dur": 3.2, "actores": [{"pieza": "carreras", "color": "#f0b020", "numero": 7, "x": -50, "y": 2, "giro": 0}, {"pieza": "carreras", "color": "#3c68d0", "x": -54, "y": -2}, {"pieza": "carreras", "color": "#d83c3c", "x": -58, "y": 2}], "camara": {"centro": [-52, 0, 0.8], "ancho": 13, "giro": 40, "altura": 8, "movimiento": {"tipo": "orbita", "cuanto": -60}}, "textos": [{"estilo": "titulo", "texto": "COPA TURBO", "sub": "LA GRAN FINAL"}, {"estilo": "pulsa", "texto": "PULSA INICIO", "desde": 1.4}]},
      {"nombre": "Salida", "mundo": "pista", "dur": 6, "corte": "batalla", "actores": [{"id": "a", "pieza": "carreras", "color": "#f0b020", "ruta": [[-50, 2], [-10, 2], [10, -1], [60, -1]], "vel": 15, "curva": "arranca", "desde": 1}, {"id": "b", "pieza": "carreras", "color": "#3c68d0", "ruta": [[-44, -2], [60, -3]], "vel": 12, "desde": 1}, {"id": "c", "pieza": "carreras", "color": "#d83c3c", "ruta": [[-40, 3.4], [60, 4]], "vel": 10.5, "desde": 1}], "camara": [{"sigue": "a", "vista": "carrera", "ancho": 8.5}, {"desde": 4, "sigue": "a", "vista": "perfil", "ancho": 9, "altura": 5}], "hud": {"vuelta": "3/3", "puesto": "3°", "tiempo": 61.2}, "textos": [{"estilo": "grito", "texto": "¡YA!", "desde": 0.9, "hasta": 1.9}], "sonidos": [{"tipo": "acelera", "en": 1}]},
      {"nombre": "Meta", "mundo": "pista", "dur": 4, "actores": [{"id": "a", "pieza": "carreras", "color": "#f0b020", "ruta": [[14, -1], [58, -1]], "vel": 15}, {"id": "b", "pieza": "carreras", "color": "#3c68d0", "ruta": [[10, -4], [54, -4]], "vel": 14}], "camara": {"centro": [40, 0, 1.6], "ancho": 17, "giro": 62, "altura": 5, "mano": 0.6}, "efectos": [{"tipo": "confeti", "en": [40, 0], "desde": 1.6, "tam": 2, "n": 70}], "textos": [{"estilo": "grito", "texto": "¡PRIMER LUGAR!", "desde": 1.9}]},
      {"nombre": "Podio", "mundo": "pista", "dur": 3.4, "corte": "tiras", "actores": [{"id": "rayo", "x": -20, "y": -9, "accion": [[0, "salta"], [1.2, "victoria"]], "cara": "feliz"}], "camara": {"sigue": "rayo", "plano": "entero", "vista": "heroe", "movimiento": "acerca"}, "efectos": [{"tipo": "confeti", "en": "rayo"}], "textos": [{"estilo": "objeto", "texto": "Copa de oro", "icono": "estrella", "desde": 0.8}], "musica": "victoria"}
    ]
  },
  {
    "titulo": "¿Cuánto cabe en un disco?",
    "formato": "9:16",
    "musica": {"tema": "menu", "vol": 0.6},
    "reparto": {"lia": {"nombre": "Lía", "silueta": "curva", "pelo": "melena", "colorPelo": "#b8402c", "ropa": "overol", "color": "#e8c040", "gafas": true}},
    "mundos": {
      "lab": {"suelo": "cuadros", "hora": "interior", "cielo": ["#2a3a78", "#6a7ac8"], "niebla": 60, "piezas": [{"pieza": "computador", "x": -2, "y": -1.6}, {"pieza": "tele", "x": 2, "y": -1.8}, {"pieza": "planta", "x": 3.4, "y": -1.2}]},
      "torre": {"suelo": "cuadros", "hora": "interior", "cielo": ["#2a3a78", "#6a7ac8"], "niebla": 90, "piezas": [{"pieza": "cilindro", "x": 1.4, "y": 0, "w": 1.4, "d": 1.4, "h": 0.12, "color": "#c8d0e8", "repite": {"n": 40, "paso": [0, 0, 0.16], "colores": ["#c8d0e8", "#a8b4dc", "#e8d0e0"]}}]}
    },
    "escenas": [
      {"nombre": "Disco", "mundo": "lab", "dice": "En un disco de los noventa cabían seiscientos cincuenta megas.", "actores": [{"id": "lia", "x": 0, "y": 0, "accion": [[0, "muestra"]], "tiene": "disco", "mira": "camara"}], "camara": {"sigue": "lia", "ancho": 4, "giro": 14, "altura": 5, "movimiento": "acerca"}, "textos": [{"estilo": "numero", "de": 0, "a": 650, "sufijo": " MB", "texto": "en un solo disco", "desde": "@seiscientos", "pos": "arriba"}]},
      {"nombre": "Hoy", "mundo": "lab", "dice": "Un juego de hoy puede pesar cien gigas.", "actores": [{"id": "lia", "x": 0, "y": 0, "accion": [[0, "habla"], ["@cien", "sorpresa"]], "cara": [[0, "normal"], ["@cien", "susto"]]}], "camara": {"sigue": "lia", "plano": "medio", "giro": -18, "altura": 3, "movimiento": "acerca"}, "textos": [{"estilo": "numero", "de": 0, "a": 100, "sufijo": " GB", "texto": "un juego de hoy", "desde": "@cien", "pos": "arriba", "color": "fuego"}]},
      {"nombre": "Torre", "mundo": "torre", "corte": "tiras", "dice": "Son más de ciento cincuenta discos, uno encima de otro.", "cola": 0.5, "actores": [{"id": "lia", "x": -0.8, "y": 0.6, "giro": 60, "accion": "senalaArriba", "mira": [1.4, 0, 5]}], "camara": {"centro": [0.4, 0, 1.2], "ancho": 4.5, "giro": 10, "altura": 6, "a": {"centro": [0.6, 0, 3], "ancho": 8, "altura": -4}}, "textos": [{"estilo": "numero", "de": 1, "a": 150, "prefijo": "+", "texto": "discos", "desde": "@ciento", "pos": "arriba"}]}
    ]
  },
  {
    "titulo": "Vitrina de mundos",
    "formato": "16:9",
    "musica": {"tema": "aventura", "vol": 0.7},
    "reparto": {"kai": {"nombre": "Kai", "pelo": "cresta", "colorPelo": "#3c50c8", "ropa": "abrigo", "color": "#5a3c8c"}, "nox": {"nombre": "Nox", "raza": "demonio", "ropa": "armadura", "color": "#3a2c3c", "capa": "#a02c2c"}, "maga": {"nombre": "Maga", "silueta": "curva", "pelo": "largo", "colorPelo": "#e8e0f0", "ropa": "vestido", "color": "#3c6cb8", "sombrero": "mago", "colorSombrero": "#3c6cb8"}},
    "mundos": {
      "mazmorra": {"mapa": {"planta": ["#########", "#...C...#", "#.a...a.#", "#...B...#", "####.####", "   #.#   ", "####.####", "#b.....b#", "#...A...#", "#########"], "leyenda": {"a": {"pieza": "antorcha"}, "b": {"pieza": "fogata"}, "C": {"pieza": "cofre", "id": "cofre"}}}},
      "ciudad": {"suelo": "cemento", "hora": "noche", "cielo": {"ciudad": 1}, "calles": [{"eje": "x", "en": 0}, {"eje": "y", "en": 0}], "piezas": [{"pieza": "farola", "x": -30, "y": 5, "repite": {"n": 6, "paso": [12, 0]}}, {"pieza": "neon", "x": 12, "y": -5.6, "letrero": "ARCADE"}, {"pieza": "semaforo", "x": 5.2, "y": 5.2}], "zonas": [{"tipo": "edificios", "x": -45, "y": -45, "w": 90, "d": 39, "densidad": 1}, {"tipo": "torres", "x": -60, "y": -90, "w": 120, "d": 40}], "trafico": [{"calle": 0, "n": 5, "vel": 9}, {"calle": 0, "n": 4, "vel": 8, "sentido": -1}], "gente": [{"pieza": "persona", "ruta": [[-40, 4.6], [40, 4.6]], "repite": {"n": 5, "paso": [-7, 0], "colores": ["#c84c3c", "#3c78c8", "#4a8c5a"]}}]},
      "estacion": {"suelo": "nada", "hora": "espacio", "piezas": [{"pieza": "plataforma", "w": 16, "d": 12, "x": 0, "y": 0, "z": -1, "textura": "panel", "color": "#8a94a8"}, {"pieza": "panel", "x": -3, "y": -3}, {"pieza": "tanque", "x": 3, "y": -3, "color": "#50e8a0"}, {"pieza": "portal", "x": 0, "y": -4.4, "gira": 0}]},
      "lava": {"suelo": "lava", "hora": "infierno", "piezas": [{"pieza": "plataforma", "x": 0, "y": 0, "w": 12, "d": 8, "h": 1, "textura": "roca", "color": "#6a5048"}, {"pieza": "trono", "x": 0, "y": -2.6, "z": 1}, {"pieza": "columna", "x": -4.6, "y": -2.6, "z": 1}, {"pieza": "columna", "x": 4.6, "y": -2.6, "z": 1}]}
    },
    "escenas": [
      {"nombre": "Mazmorra", "mundo": "mazmorra", "dur": 6, "actores": [{"id": "kai", "ruta": ["A", "B"], "vel": 2.6, "tiene": "antorcha", "accion": [[0, "carga"]]}, {"id": "cofre2", "pieza": "cofre", "en": "C", "y": 1.5, "abre": 5}], "camara": [{"sigue": "kai", "vista": "tercera", "ancho": 5}, {"desde": 3.6, "sigue": "kai", "vista": "frente", "plano": "medio"}], "hud": {"nombre": "KAI", "vida": 82, "energia": 60, "cuenta": 12, "icono": "llave"}},
      {"nombre": "Ciudad", "mundo": "ciudad", "dur": 4.4, "corte": "persianas", "clima": "lluvia", "actores": [{"id": "kai", "ruta": [[-8, -4.6], [4, -4.6]]}], "camara": {"sigue": "kai", "ancho": 9, "giro": 24, "altura": 15, "a": {"ancho": 22, "altura": 20, "giro": 40}}, "textos": [{"estilo": "lugar", "texto": "Puerto Neón", "sub": "distrito sur"}]},
      {"nombre": "Estación", "mundo": "estacion", "dur": 4, "corte": "espiral", "actores": [{"id": "maga", "x": -0.8, "y": 0, "accion": "conjura", "mira": "dron"}, {"id": "dron", "pieza": "dron", "x": 1.4, "y": 0.4, "giro": 180}], "efectos": [{"tipo": "portal", "en": [0, -3.4, 0]}], "camara": {"centro": [0, -1, 1.2], "ancho": 8, "giro": -20, "altura": 12, "movimiento": {"tipo": "orbita", "cuanto": 50}}},
      {"nombre": "Batalla", "mundo": "lava", "dur": 5, "corte": "batalla", "musica": "batalla", "actores": [{"id": "maga", "x": -3, "y": 0.6, "z": 1, "giro": 0, "accion": [[0, "guardia"], [1, "conjura"], [2.4, "guardia"]], "tiene": "baston"}, {"id": "nox", "x": 3, "y": 0.4, "z": 1, "giro": 180, "accion": [[0, "guardia"], [1.8, "recibe"], [2.6, "ataca"]], "tiene": "espadon"}], "efectos": [{"tipo": "disparo", "en": "maga", "a": "nox", "desde": 1.4, "color": "#60b0ff", "tam": 1.4}, {"tipo": "explosion", "en": "nox", "desde": 1.8}], "camara": [{"centro": [0, 0, 1.9], "ancho": 10, "giro": 20, "altura": 14, "movimiento": {"tipo": "orbita", "cuanto": 24}}, {"desde": 2.6, "sigue": "nox", "plano": "entero", "vista": "heroe"}], "hud": {"nombre": "MAGA", "vida": 64, "energia": [[0, 80], [1.2, 52]], "jefe": {"nombre": "NOX", "vida": [[0, 100], [1.8, 61]]}}, "textos": [{"estilo": "menu", "opciones": ["Atacar", "Magia", "Objeto"], "elige": 1, "cuando": 0.9, "hasta": 1.3, "pos": [420, 700]}]}
    ]
  },
  {
    "titulo": "Taxi de noche",
    "formato": "16:9",
    "musica": "noche",
    "subtitulado": "cine",
    "consola": {"resolucion": 360, "temblor": 0.6, "deforma": 0.4, "tramado": 0.8, "colores": 48, "posturas": 15},
    "reparto": {
      "chofer": {"nombre": "Chofer", "pelo": "corto", "colorPelo": "#17110f", "bigote": true, "ropa": "chaqueta", "color": "#4a4a30", "color2": "#6a2a26", "pantalon": "#23252e", "piel": "#cf9a74", "ojos": "#2a1c14"},
      "rubia": {"silueta": "curva", "pelo": "largo", "colorPelo": "#e8dcb0", "ropa": "chaqueta", "color": "#22202c", "pantalon": "#34508c", "piel": "#d8a888"},
      "coral": {"silueta": "curva", "pelo": "melena", "colorPelo": "#a0582c", "ropa": "vestido", "color": "#d06a52", "piel": "#e0b090"},
      "blanca": {"silueta": "curva", "pelo": "melena", "colorPelo": "#2a1a14", "ropa": "camisa", "color": "#b8b098", "pantalon": "#c8bc9c", "piel": "#b88058"},
      "camisa": {"pelo": "corto", "colorPelo": "#1a1412", "ropa": "camisa", "color": "#8c7434", "pantalon": "#1c1c22", "sombrero": "gorra", "colorSombrero": "#2a2420", "complexion": "fuerte", "piel": "#c08c64"},
      "musculosa": {"pelo": "afro", "colorPelo": "#140e0c", "ropa": "camiseta", "color": "#c0bca8", "pantalon": "#7c90b0", "piel": "#6a4430"},
      "roja": {"pelo": "rapado", "ropa": "camiseta", "color": "#a83028", "pantalon": "#3c5484", "sombrero": "sombrero", "colorSombrero": "#d8c8a0", "piel": "#b07c58"},
      "azul": {"pelo": "corto", "colorPelo": "#2a1c14", "ropa": "camisa", "color": "#7c9cb4", "pantalon": "#24242c", "sombrero": "sombrero", "colorSombrero": "#c8b890", "piel": "#a8744c"},
      "gris": {"pelo": "corto", "colorPelo": "#120c0a", "ropa": "camiseta", "color": "#a8a48c", "pantalon": "#3c3c34", "piel": "#946040"}
    },
    "mundos": {
      "acera": {
        "suelo": "asfalto",
        "color": "#4a4648",
        "hora": "madrugada",
        "niebla": {"color": "#060405", "de": 14, "a": 40},
        "calles": [{"eje": "x", "en": 8, "ancho": 9, "acera": 3.5}],
        "piezas": [
          {
            "pieza": "escaparate",
            "x": 6.2,
            "y": -3,
            "w": 5,
            "h": 4,
            "color": "#701814",
            "acento": "#ffd88a",
            "texto": "CAFÉ 2|CALDO|PAN 1",
            "letrero": "LONCHERÍA",
            "fondoLetrero": "#7a1812",
            "tinta": "#ffe4a0",
            "zocalo": "#3a2420",
            "luz": 0.6
          },
          {
            "pieza": "escaparate",
            "x": 0.2,
            "y": -3,
            "w": 7,
            "h": 4,
            "color": "#8c1e16",
            "acento": "#ffcf86",
            "texto": "DESAYUNOS|HUEVOS 90|TINTO 25|SOPA DEL DÍA",
            "letrero": "DESAYUNOS 24 HORAS",
            "fondoLetrero": "#8c1c14",
            "tinta": "#ffe9b0",
            "zocalo": "#221616",
            "semilla": 3,
            "luz": 0.6
          },
          {
            "pieza": "escaparate",
            "x": -5.1,
            "y": -3,
            "w": 3.6,
            "h": 4,
            "color": "#b09a60",
            "acento": "#ffe27a",
            "texto": "AREPAS|JUGOS",
            "letrero": "EMPANADAS",
            "fondoLetrero": "#2c5a3c",
            "tinta": "#f4e48c",
            "zocalo": "#a09870",
            "toldo": "#b04c34",
            "semilla": 5,
            "luz": 0.75
          },
          {
            "pieza": "escaparate",
            "x": -10,
            "y": -3,
            "w": 6.2,
            "h": 4,
            "color": "#988c70",
            "acento": "#8cf0a4",
            "puerta": true,
            "texto": "$ 4500|REVISTAS",
            "letrero": "DROGUERÍA LA 22",
            "fondoLetrero": "#d0c498",
            "tinta": "#4c2c20",
            "zocalo": "#9c9478",
            "toldo": "#a83c30",
            "semilla": 8,
            "luz": 0.7
          },
          {"pieza": "bloque", "x": -13.6, "y": -3, "w": 1, "d": 6, "h": 5, "textura": "ladrillo", "color": "#5c3428"},
          {"pieza": "bloque", "x": -18.1, "y": -3.2, "w": 8, "d": 6, "h": 5, "textura": "chapa", "color": "#262228"},
          {"pieza": "bloque", "x": -26, "y": -3, "w": 8, "d": 6, "h": 5, "textura": "ladrillo", "color": "#342420"},
          {"pieza": "bloque", "x": 12, "y": -3, "w": 7, "d": 6, "h": 5, "textura": "ladrillo", "color": "#342420"},
          {"pieza": "basura", "x": 2.6, "y": 2.6},
          {"pieza": "hidrante", "x": -3.4, "y": 3.2, "color": "#4a3028"},
          {"pieza": "auto", "x": -15.2, "y": 4.7, "giro": 180, "color": "#14161c", "acento": "#1c222a", "luz": 0},
          {"pieza": "auto", "x": -20.6, "y": 4.7, "giro": 180, "color": "#1c1416", "acento": "#1c222a", "luz": 0}
        ],
        "luces": [{"x": -1, "y": 3, "z": 3.4, "color": "#ffb070", "radio": 9, "fuerza": 0.5}, {"x": -8, "y": 3.4, "z": 3.4, "color": "#ffd898", "radio": 9, "fuerza": 0.5}]
      },
      "avenida": {
        "suelo": "asfalto",
        "color": "#3c3a3e",
        "hora": "madrugada",
        "niebla": {"color": "#050405", "de": 10, "a": 140},
        "piezas": [
          {"pieza": "bokeh", "x": 32, "y": -13, "w": 8, "d": 5, "h": 3.4, "z": 0.6, "n": 9, "radio": 0.42, "colores": ["#ffe9a0", "#fff2c0", "#ffd070"], "luz": 1.2},
          {"pieza": "bokeh", "x": 30, "y": -11, "w": 1, "d": 2.6, "h": 0.1, "z": 0.8, "n": 3, "radio": 0.4, "colores": ["#fff0b8"], "luz": 1.4},
          {"pieza": "bokeh", "x": 32, "y": 9, "w": 6, "d": 15, "h": 3.4, "z": 0.5, "n": 26, "radio": 0.5, "largo": 3.2, "colores": ["#48f0a0", "#58e8b0", "#2cc890", "#8cf8c0", "#ffd070"], "luz": 1},
          {"pieza": "bokeh", "x": 30, "y": 7.5, "w": 1, "d": 3, "h": 0.4, "z": 3.7, "n": 3, "radio": 0.55, "largo": 3, "colores": ["#ff3424"], "luz": 1.5}
        ]
      },
      "lateral": {
        "suelo": "asfalto",
        "color": "#3c3a3e",
        "hora": "madrugada",
        "niebla": {"color": "#040506", "de": 8, "a": 120},
        "piezas": [
          {"pieza": "bokeh", "x": 3, "y": -9, "w": 1, "d": 0.5, "h": 0.1, "z": 1.8, "n": 3, "radio": 0.22, "largo": 13, "colores": ["#50f0c0"]},
          {"pieza": "bokeh", "x": 5, "y": -14, "w": 14, "d": 4, "h": 2, "z": 0.8, "n": 12, "radio": 0.36, "colores": ["#2c6a60", "#285048", "#6a3c30"], "luz": 0.8},
          {"pieza": "bokeh", "x": 12.5, "y": -10, "w": 3, "d": 0.4, "h": 0.2, "z": 2.9, "n": 6, "radio": 0.5, "largo": 4, "colores": ["#c8a070", "#a8583c"], "luz": 0.6},
          {"pieza": "bokeh", "x": 13, "y": -11, "w": 8, "d": 3, "h": 1.2, "z": 0.8, "n": 26, "radio": 0.26, "colores": ["#ffb080", "#ff6a50", "#ffe0a0", "#8cd890"], "luz": 0.8},
          {"pieza": "bokeh", "x": 14.6, "y": -9, "w": 0.2, "d": 0.2, "h": 0.1, "z": 2.0, "n": 1, "radio": 0.42, "colores": ["#ff3020"], "luz": 1.4}
        ],
        "luces": [
          {"x": 1.5, "y": 1.5, "z": 2.2, "color": "#ffd0a0", "radio": 5, "fuerza": 0.7},
          {"x": 6, "y": 1.5, "z": 2.2, "color": "#a0e8d0", "radio": 5, "fuerza": 0.5},
          {"x": 10, "y": 1.5, "z": 2.2, "color": "#ffc890", "radio": 5, "fuerza": 0.7},
          {"x": 14, "y": 1.5, "z": 2.2, "color": "#ffb090", "radio": 5, "fuerza": 0.6}
        ]
      },
      "atras": {
        "suelo": "asfalto",
        "color": "#3c3a3e",
        "hora": "madrugada",
        "niebla": {"color": "#050405", "de": 10, "a": 140},
        "piezas": [
          {"pieza": "bokeh", "x": -26, "y": -1, "w": 10, "d": 16, "h": 5, "z": 1.2, "n": 30, "radio": 0.55, "colores": ["#58d890", "#b8f0c0", "#ff5a40", "#ffd890", "#40c0a0"], "luz": 0.95},
          {"pieza": "bokeh", "x": -20, "y": 1.2, "w": 1, "d": 3, "h": 0.1, "z": 1.5, "n": 5, "radio": 0.5, "colores": ["#fff0b0"], "luz": 1.3},
          {"pieza": "bokeh", "x": -18, "y": -4, "w": 0.5, "d": 1, "h": 1, "z": 2.6, "n": 2, "radio": 0.75, "colores": ["#ff2c1c"], "luz": 1.3}
        ],
        "luces": [{"x": 2.2, "y": -2.2, "z": 2.3, "color": "#ffc898", "radio": 4.5, "fuerza": 0.6}, {"x": 6.6, "y": -2.2, "z": 2.3, "color": "#ffc898", "radio": 4.5, "fuerza": 0.6}]
      },
      "mojada": {
        "suelo": "asfalto",
        "color": "#56554a",
        "hora": "madrugada",
        "mojado": 1,
        "niebla": {"color": "#050604", "de": 8, "a": 50},
        "piezas": [
          {"pieza": "bloque", "x": 20.2, "y": 0, "w": 0.16, "d": 40, "h": 0.02, "textura": "liso", "color": "#e4e0c8"},
          {"pieza": "bloque", "x": 48, "y": 0.95, "w": 46, "d": 0.035, "h": 0.015, "giro": 0.6, "textura": "liso", "color": "#8c9468"},
          {"pieza": "bloque", "x": 48, "y": 1.1, "w": 46, "d": 0.035, "h": 0.015, "giro": 0.8, "textura": "liso", "color": "#8c9468"},
          {"pieza": "bloque", "x": 48, "y": 1.5, "w": 46, "d": 0.035, "h": 0.015, "giro": 0.4, "textura": "liso", "color": "#8c9468"},
          {"pieza": "bloque", "x": 48, "y": -0.7, "w": 46, "d": 0.035, "h": 0.015, "giro": -0.6, "textura": "liso", "color": "#8c9468"},
          {"pieza": "bloque", "x": 48, "y": -0.85, "w": 46, "d": 0.035, "h": 0.015, "giro": -0.4, "textura": "liso", "color": "#8c9468"}
        ],
        "luces": [
          {"x": 62, "y": 0.6, "z": 7, "color": "#c8f070", "radio": 12, "fuerza": 2.4},
          {"x": 66, "y": -9, "z": 6, "color": "#e8f0b0", "radio": 9, "fuerza": 1},
          {"x": 64, "y": -12.5, "z": 6, "color": "#d8e8c0", "radio": 9, "fuerza": 1},
          {"x": 70, "y": -1.8, "z": 6, "color": "#30d8c8", "radio": 8, "fuerza": 1},
          {"x": 46, "y": 0.5, "z": 6, "color": "#a8d860", "radio": 10, "fuerza": 1.3}
        ]
      }
    },
    "escenas": [
      {
        "nombre": "La acera",
        "mundo": "acera",
        "dur": 9,
        "actores": [
          {"id": "taxi", "pieza": "cabina_auto", "ruta": [[0.5, 7.6], [-18, 7.6]], "vel": 1.9},
          {"id": "rubia", "ruta": [[-1.2, 1.5], [-10.6, 1.7]], "vel": 1.15},
          {"id": "coral", "ruta": [[-0.4, 1], [-6.2, 0.9]], "vel": 1.25},
          {"id": "musculosa", "ruta": [[-2, 0.9], [-9, 1.1]], "vel": 1.2},
          {"id": "azul", "ruta": [[-4.4, 2.1], [3, 2.4]], "vel": 1.3},
          {"id": "camisa", "ruta": [[-6.4, 2.8], [2, 2.9]], "vel": 1.15},
          {"id": "roja", "ruta": [[-6, 1.9], [2, 2]], "vel": 1.1},
          {"id": "blanca", "x": -9.2, "y": 0.9, "giro": 40, "accion": "habla"},
          {"id": "gris", "x": -8.4, "y": 1.2, "giro": 200, "accion": "cruza"},
          {"id": "p1", "pieza": "persona", "pelo": "largo", "colorPelo": "#2a1812", "silueta": "curva", "ropa": "camisa", "color": "#4c7c74", "pantalon": "#2c2c34", "x": 2, "y": 0.6, "giro": 80, "accion": "espera"},
          {"id": "p2", "pieza": "persona", "pelo": "afro", "colorPelo": "#140e0c", "ropa": "camiseta", "color": "#b8b298", "pantalon": "#2a2c38", "piel": "#6a4430", "x": -11.7, "y": 2.1, "giro": -70, "accion": "espera"},
          {"id": "p3", "pieza": "persona", "pelo": "corto", "colorPelo": "#1c1410", "ropa": "camiseta", "color": "#989078", "pantalon": "#2c2824", "piel": "#9a6848", "x": -12.6, "y": 1.8, "giro": -110, "accion": "cruza"},
          {"id": "p4", "pieza": "persona", "pelo": "cresta", "colorPelo": "#180e0a", "ropa": "camiseta", "color": "#94402c", "pantalon": "#24242c", "piel": "#a87450", "x": -13.5, "y": 1.2, "giro": 10, "accion": "habla"},
          {
            "id": "p5",
            "pieza": "persona",
            "pelo": "corto",
            "ropa": "camisa",
            "color": "#d8d0b8",
            "pantalon": "#2c2c34",
            "sombrero": "sombrero",
            "colorSombrero": "#e0d8bc",
            "piel": "#7c5038",
            "x": -16.8,
            "y": 1.4,
            "giro": 30,
            "accion": "espera"
          },
          {"id": "p6", "pieza": "persona", "silueta": "curva", "pelo": "melena", "colorPelo": "#7c3820", "ropa": "vestido", "color": "#b03c34", "x": -15.8, "y": 1.1, "giro": 160, "accion": "rie"}
        ],
        "camara": {"monta": "taxi", "ojo": [-0.76, 0.02, 1.27], "centro": [-0.7, 6, 1.42], "lente": 2.1, "mano": 0.5},
        "sonidos": [{"tipo": "ciudad", "en": 0, "dura": 9, "vol": 0.8}]
      },
      {
        "nombre": "La nuca",
        "mundo": "avenida",
        "dur": 1.75,
        "actores": [{"id": "taxi", "pieza": "cabina_auto", "ruta": [[0, 0], [30, 0]], "vel": 5}, {"id": "chofer", "monta": "taxi", "accion": "maneja"}],
        "camara": {"monta": "taxi", "ojo": [-1.12, -0.28, 1.27], "centro": [0.7, -0.2, 1.17], "mano": 0.4},
        "sonidos": [{"tipo": "ciudad", "en": 0, "dura": 1.75, "vol": 0.6}]
      },
      {
        "nombre": "El perfil",
        "mundo": "lateral",
        "dur": 1.67,
        "actores": [{"id": "taxi", "pieza": "cabina_auto", "ruta": [[0, 0], [40, 0]], "vel": 7}, {"id": "chofer", "monta": "taxi", "accion": "maneja"}],
        "camara": {"monta": "taxi", "ojo": [0.2, 0.62, 1.2], "centro": [0.16, -0.38, 1.14], "mano": 0.4},
        "sonidos": [{"tipo": "ciudad", "en": 0, "dura": 1.67, "vol": 0.6}]
      },
      {
        "nombre": "El volante",
        "mundo": "atras",
        "dur": 2.33,
        "actores": [{"id": "taxi", "pieza": "cabina_auto", "ruta": [[0, 0], [30, 0]], "vel": 2.5}, {"id": "chofer", "monta": "taxi", "accion": "maneja"}],
        "camara": {"monta": "taxi", "ojo": [1.25, -0.1, 1.2], "centro": [-0.1, -0.26, 1.14], "mano": 0.4},
        "sonidos": [{"tipo": "ciudad", "en": 0, "dura": 2.33, "vol": 0.6}]
      },
      {
        "nombre": "La calle mojada",
        "mundo": "mojada",
        "dur": 7,
        "actores": [{"id": "taxi", "pieza": "cabina_auto", "ruta": [[0, 0], [60, 0]], "vel": 5.2}],
        "camara": {"monta": "taxi", "ojo": [2.6, 0, 1.15], "centro": [6.4, 0, 0], "mano": 0.6, "a": {"ojo": [2.6, 0, 1.15], "centro": [7.6, 0, 0.2]}},
        "sonidos": [{"tipo": "ciudad", "en": 0, "dura": 7, "vol": 0.7}],
        "fundido": "sale"
      }
    ],
    "subtitulos": [
      {"desde": 1.5, "hasta": 4.3, "texto": "De noche salen todos."},
      {"desde": 4.5, "hasta": 9, "texto": "Los que no duermen, los que perdieron el último bus, los que nadie espera."},
      {"desde": 10.6, "hasta": 13, "texto": "Cansados… solos…"},
      {"desde": 15.9, "hasta": 19.8, "texto": "Algún día va a caer una lluvia de verdad, y esta calle va a amanecer limpia."}
    ]
  },
  {
    "titulo": "Abierto toda la noche",
    "formato": "9:16",
    "acabado": "tienda",
    "letra": "maquina",
    "musica": {"tema": "misterio", "vol": 0.4},
    "reparto": {
      "nora": {
        "nombre": "Nora",
        "estilo": "realista",
        "silueta": "curva",
        "pelo": "melena",
        "colorPelo": "#5a2c18",
        "piel": "#e0b090",
        "ropa": "camiseta",
        "color": "#3c6c84",
        "pantalon": "#24242c",
        "botas": "#4a2c20"
      },
      "ines": {
        "nombre": "Inés",
        "estilo": "realista",
        "silueta": "curva",
        "pelo": "corto",
        "colorPelo": "#c8a050",
        "piel": "#e8bc9c",
        "ropa": "chaqueta",
        "color": "#3c2418",
        "color2": "#c8c4b8",
        "pantalon": "#3c4c64",
        "botas": "#5c3820"
      }
    },
    "mundos": {
      "esquina": {
        "suelo": "losas",
        "hora": "noche_azul",
        "calles": [{"eje": "x", "en": 11, "ancho": 8, "acera": 1.5, "suelo": "asfalto_roto", "color": "#5c5c68"}],
        "piezas": [
          {"pieza": "minimercado", "x": 0, "y": -3.5, "w": 12, "d": 7, "letrero": "LA ESQUINA"},
          {"pieza": "torre_anuncio", "x": 8.4, "y": 2.5, "letrero": "24 HORAS", "texto": "CAFE|HIELO|PAN"},
          {"pieza": "telefono_publico", "id": "tel", "x": -7.4, "y": 0.4},
          {"pieza": "marcador", "x": -7.4, "y": 0.6, "alto": 2.6},
          {"pieza": "burbuja", "x": 3.4, "y": 3.4, "dentro": "lata", "letrero": "CHISPA"},
          {"pieza": "carrito", "x": 4.6, "y": 1.1, "giro": 24},
          {"pieza": "jardinera", "x": -4.6, "y": 0.9, "w": 2},
          {"pieza": "basurero", "x": 1.9, "y": 0.6},
          {"pieza": "bolsas_basura", "x": -9.2, "y": 0.2},
          {"pieza": "poste_luz", "x": -9.4, "y": 5.4, "giro": 200},
          {"pieza": "auto", "x": 5.6, "y": 8.6, "color": "#2c3c5c"},
          {"pieza": "furgoneta", "x": -12.5, "y": 8.9, "giro": 180, "color": "#8c8478"},
          {"pieza": "cortina_local", "x": -11.4, "y": -1.2, "w": 5, "letrero": "FERRETERÍA", "h": 4.6},
          {"pieza": "bloque_pisos", "x": -15, "y": -24, "h": 27, "w": 24},
          {"pieza": "bloque_pisos", "x": 14, "y": -28, "h": 21, "w": 32, "color": "#8c94a8"},
          {"pieza": "cables", "x": -2, "y": 6.6, "w": 30, "h": 6.6}
        ]
      },
      "cerrado": {
        "suelo": "losas",
        "color": "#8c8474",
        "hora": "crepusculo",
        "piezas": [
          {"pieza": "cortina_local", "x": -3.6, "y": 0, "letrero": "CIGARRERÍA", "semilla": 1},
          {"pieza": "cortina_local", "x": 0, "y": 0, "letrero": "PAPELERÍA", "semilla": 2, "color": "#94886c", "acento": "#8c7458"},
          {"pieza": "cortina_local", "x": 3.6, "y": 0, "letrero": "RELOJERÍA", "semilla": 3, "color": "#7c7a64"},
          {"pieza": "cortina_local", "x": 7.2, "y": 0, "letrero": "TINTORERÍA", "semilla": 5},
          {"pieza": "basurero", "x": 2, "y": 1.7},
          {"pieza": "basurero", "x": 2.7, "y": 1.6, "semilla": 4},
          {"pieza": "bolsas_basura", "x": -1.9, "y": 0.7, "n": 4},
          {"pieza": "poste_luz", "x": 5.4, "y": 3.6, "giro": 180, "titila": true}
        ],
        "luces": [{"tipo": "foco", "x": -4, "y": 7, "z": 5, "hacia": [0.5, 0, 1], "angulo": 60, "color": "#c8b088", "fuerza": 1.3, "radio": 16}]
      }
    },
    "escenas": [
      {
        "dur": 4.2,
        "mundo": "esquina",
        "camara": {"ojo": [-7.6, 12.4, 1.5], "mira": [1.4, 0, 3.4], "lente": 3, "a": {"ojo": [-5.6, 11.2, 1.7], "mira": [1.4, 0, 3.4]}},
        "sonidos": [{"tipo": "grillos", "en": 0}],
        "textos": [{"estilo": "lugar", "texto": "La Esquina", "sub": "Barrio Norte, 3:07 a. m.", "desde": 0.5, "hasta": 3.8}]
      },
      {"dur": 3, "mundo": "esquina", "corte": "seco", "camara": {"ojo": [-5.7, 3.3, 1.5], "mira": [-7.4, 0.3, 1.75], "lente": 2.4, "mano": 0.4}},
      {
        "dur": 3,
        "mundo": "esquina",
        "camara": {"ojo": [1.9, 6.4, 1.15], "mira": [3.1, 2.6, 1.15], "lente": 2.6, "a": {"ojo": [2.6, 5.7, 1.1], "mira": [3.1, 2.6, 1.15]}},
        "textos": [{"estilo": "etiqueta", "texto": "+1 CHISPA", "en": [3.4, 3.4, 1.45], "desde": 1.2}]
      },
      {
        "dur": 3.2,
        "mundo": "esquina",
        "actores": [{"id": "firulais", "pieza": "perro", "color": "#1c1a1c", "x": 0.7, "y": 4.4, "giro": 235, "escala": 1.3}],
        "camara": {"ojo": [2.4, 8.4, 1.05], "mira": [-0.1, 0, 2.5], "lente": 3}
      },
      {
        "dur": 5,
        "mundo": "cerrado",
        "acabado": "callejon",
        "corte": {"tipo": "fundido", "dur": 0.8},
        "actores": [{"id": "nora", "ruta": [[-2.9, 1.6], [4, 1.6]], "vel": 1.15}, {"id": "ines", "ruta": [[-3.4, 2.4], [4, 2.4]], "vel": 1.15}],
        "camara": {"ojo": [3.0, 6.6, 1.55], "mira": [-1.0, 0.6, 1.75], "lente": 3},
        "textos": [{"estilo": "pulsa", "texto": "PULSA {x} PARA JUGAR", "desde": 0.8, "pos": [540, 1240]}]
      }
    ]
  },
  {
    "titulo": "El cuarto del 99",
    "formato": "9:16",
    "acabado": "nostalgia",
    "musica": {"tema": "noche", "vol": 0.5},
    "mundos": {
      "cuarto": {
        "suelo": "nada",
        "hora": "cuarto_azul",
        "piezas": [
          {"pieza": "cuarto", "w": 4.6, "d": 4.4, "h": 2.7, "textura": "papel_rayas", "color": "#8078b0", "suelo": "parquet_viejo", "acento": "#8c6450"},
          {"pieza": "cajonera", "id": "c", "x": 0.35, "y": -1.9},
          {"pieza": "televisor", "id": "tv", "sobre": "c", "x": -0.16, "muestra": "dibujos"},
          {"pieza": "lampara_mesa", "sobre": "c", "x": 0.4, "y": 0.05, "luz": "#ff9c50"},
          {"pieza": "reproductor", "sobre": "tv", "x": -0.03, "y": -0.05, "texto": "3:07"},
          {"pieza": "poster", "x": -1.0, "y": -2.18, "z0": 1.05, "diseno": "ovni"},
          {"pieza": "poster", "x": -0.15, "y": -2.18, "z0": 1.62, "w": 0.55, "h": 0.75, "diseno": "banda"},
          {"pieza": "poster", "x": 1.1, "y": -2.18, "z0": 1.15, "diseno": "sol"},
          {"pieza": "poster", "x": -1.8, "y": -2.18, "z0": 0.95, "diseno": "gato"},
          {"pieza": "cama_colcha", "id": "cama", "x": -0.55, "y": 1.1, "giro": 180},
          {"pieza": "bolsa", "sobre": "cama", "x": -0.4, "y": 0.72, "giro": 150},
          {"pieza": "ventilador_techo", "x": 0, "y": -0.5, "h": 2.7}
        ],
        "luces": [
          {
            "tipo": "foco",
            "x": 2.1,
            "y": 1.5,
            "z": 2.5,
            "hacia": [-1.6, -2.2, 1.35],
            "angulo": 40,
            "color": "#8478f0",
            "fuerza": 2.6,
            "forma": "persiana",
            "borde": 0.1,
            "radio": 9
          }
        ]
      },
      "rincon": {
        "suelo": "nada",
        "hora": "cuarto_azul",
        "piezas": [
          {"pieza": "cuarto", "w": 4, "d": 4, "h": 2.7, "textura": "papel_rayas", "color": "#8c84b8", "suelo": "moqueta", "acento": "#5c4c6c"},
          {"pieza": "ventana_noche", "x": -0.75, "y": -1.95, "w": 1.1, "h": 1.35, "z0": 1.0, "diseno": "noche", "color": "#8c84a8"},
          {"pieza": "escritorio", "id": "e", "x": 0.15, "y": -1.55, "w": 1.7, "color": "#5c3c30"},
          {"pieza": "monitor", "sobre": "e", "x": 0.25, "y": -0.06, "giro": -14, "muestra": "escritorio"},
          {"pieza": "teclado", "sobre": "e", "x": 0.15, "y": 0.22, "giro": -8},
          {"pieza": "raton", "sobre": "e", "x": 0.52, "y": 0.22, "giro": -12},
          {"pieza": "cafe", "sobre": "e", "x": -0.42, "y": 0.08, "color": "#b0a8c0"},
          {"pieza": "torre_pc", "sobre": "e", "x": 0.68, "y": -0.08, "giro": -10},
          {"pieza": "parlante", "sobre": "e", "x": -0.12, "y": -0.12, "giro": 12},
          {"pieza": "repisa", "x": 0.75, "y": -1.86, "w": 1.3, "z0": 1.75, "semilla": 3}
        ],
        "luces": [{"tipo": "foco", "x": -1.9, "y": 1.2, "z": 2.5, "hacia": [0.3, -1.5, 0.8], "angulo": 44, "color": "#8c7ce8", "fuerza": 1.8, "forma": "ventana", "radio": 8}]
      },
      "sala": {
        "suelo": "nada",
        "hora": "cuarto_azul",
        "piezas": [
          {"pieza": "cuarto", "w": 4.4, "d": 4.4, "h": 2.7, "textura": "panel_madera", "color": "#7c5c4c", "suelo": "moqueta", "acento": "#6c4c50"},
          {"pieza": "cajonera", "id": "m", "x": 0, "y": -1.7, "w": 1.3, "alto": 0.5},
          {"pieza": "televisor", "sobre": "m", "x": 0, "w": 0.78, "h": 0.62, "color": "#5c4030", "muestra": "carrera", "vela": true},
          {"pieza": "videoconsola", "id": "k", "x": 0.05, "y": -0.95},
          {"pieza": "pizza", "x": -0.55, "y": -0.25, "giro": 20},
          {"pieza": "lata", "x": 0.42, "y": -0.5},
          {"pieza": "lata", "x": 0.55, "y": -0.36, "color": "#c03028", "letrero": "TROPI"},
          {"pieza": "revista", "x": 0.5, "y": 0.05, "giro": -25, "semilla": 2},
          {"pieza": "revista", "x": 0.32, "y": 0.22, "giro": 12, "semilla": 5, "z": 0.007}
        ],
        "luces": [{"tipo": "foco", "x": 1.6, "y": 1.8, "z": 2.5, "hacia": [-0.1, -0.7, 0.1], "angulo": 52, "color": "#8c80f0", "fuerza": 1.7, "forma": "ventana", "radio": 8}]
      }
    },
    "escenas": [
      {
        "dur": 4.5,
        "mundo": "cuarto",
        "camara": {"ojo": [0.1, 1.95, 1.2], "mira": [-0.12, -2, 1.32], "a": {"ojo": [0.0, 1.5, 1.25], "mira": [-0.12, -2, 1.32]}, "lente": 2.8},
        "sonidos": [{"tipo": "grillos", "en": 0}],
        "textos": [{"estilo": "lugar", "texto": "Tu cuarto", "sub": "Agosto de 1999", "desde": 0.8, "hasta": 4}]
      },
      {"dur": 3.2, "mundo": "cuarto", "camara": {"ojo": [1.5, 0.9, 0.9], "mira": [-0.3, -0.9, 2.35], "lente": 2.4}},
      {
        "dur": 4.2,
        "mundo": "rincon",
        "camara": {"ojo": [-0.6, 0.3, 1.42], "mira": [0.22, -1.7, 1.1], "lente": 3.2, "a": {"ojo": [-0.48, 0.08, 1.36], "mira": [0.22, -1.7, 1.1]}}
      },
      {
        "dur": 4.6,
        "mundo": "sala",
        "camara": {"ojo": [0.25, 1.25, 1.0], "mira": [-0.02, -1.2, 0.42], "lente": 3.2, "a": {"ojo": [0.12, 0.9, 0.92], "mira": [-0.02, -1.2, 0.42]}},
        "textos": [{"estilo": "pulsa", "texto": "PULSA {x} PARA CONTINUAR", "desde": 1, "pos": [540, 1380]}]
      }
    ]
  },
  {
    "titulo": "Bodegones de madrugada",
    "formato": "9:16",
    "acabado": "calido",
    "musica": {"tema": "triste", "vol": 0.45},
    "mundos": {
      "botellas": {
        "suelo": "nada",
        "hora": "oscuro",
        "piezas": [
          {"pieza": "cuarto", "w": 4, "d": 3, "h": 2.8, "textura": "tablas", "color": "#7ca09c", "suelo": "madera_vieja", "acento": "#6c5444"},
          {"pieza": "mesa_madera", "id": "m", "x": 0, "y": -0.6, "color": "#c08848", "w": 1.5},
          {"pieza": "botella", "sobre": "m", "x": 0.05, "y": -0.14},
          {"pieza": "botella", "sobre": "m", "x": 0.17, "y": -0.04, "giro": 40},
          {"pieza": "cenicero", "sobre": "m", "x": -0.13, "y": 0.08},
          {"pieza": "cajetilla", "sobre": "m", "x": 0.05, "y": 0.15, "giro": -24},
          {"pieza": "cigarrillo", "sobre": "m", "x": 0.0, "y": 0.035, "giro": -32}
        ],
        "luces": [{"tipo": "foco", "x": -0.9, "y": 0.9, "z": 2.1, "hacia": [0.1, -0.7, 0.85], "angulo": 40, "color": "#ffe0a0", "fuerza": 2.3, "borde": 0.12}]
      },
      "ventana": {
        "suelo": "nada",
        "hora": "cuarto_azul",
        "piezas": [
          {"pieza": "cuarto", "w": 4, "d": 3, "h": 2.8, "textura": "papel_flores", "color": "#8c7468", "suelo": "madera_vieja", "acento": "#6c5444"},
          {"pieza": "ventana_noche", "x": 0.05, "y": -1.45, "w": 1.1, "h": 1.5, "z0": 0.95, "diseno": "pisos", "cortina": "encaje"},
          {"pieza": "mesa_madera", "id": "m", "x": 0, "y": -0.9, "color": "#a84c28"},
          {"pieza": "cafe", "sobre": "m", "x": -0.06, "y": 0.06},
          {"pieza": "fruta", "sobre": "m", "x": 0.09, "y": 0.13, "diseno": "granada", "radio": 1.15},
          {"pieza": "fruta", "sobre": "m", "x": 0.18, "y": 0.24, "diseno": "granada_abierta", "radio": 1.1, "giro": -12}
        ],
        "luces": [
          {"tipo": "foco", "x": -0.9, "y": 0.7, "z": 1.8, "hacia": [0.1, -0.8, 0.78], "angulo": 38, "color": "#ffa860", "fuerza": 2.4, "borde": 0.5},
          {"tipo": "foco", "x": 0.3, "y": -1.3, "z": 2.5, "hacia": [0, -0.7, 0.7], "angulo": 60, "color": "#7c94ff", "fuerza": 1.6, "borde": 0.6}
        ]
      },
      "garajes": {
        "suelo": "concreto",
        "color": "#8c7c80",
        "hora": "crepusculo",
        "piezas": [
          {"pieza": "garaje", "x": -4, "y": -7, "numero": 14},
          {"pieza": "garaje", "x": -0.7, "y": -7, "numero": 15, "color": "#5c6454"},
          {"pieza": "garaje", "x": 2.6, "y": -7, "numero": 16, "color": "#6c5464"},
          {"pieza": "garaje", "x": 5.9, "y": -7, "numero": 17},
          {"pieza": "bloque_pisos", "x": -9, "y": -34, "h": 24},
          {"pieza": "bloque_pisos", "x": 17, "y": -38, "h": 30},
          {"pieza": "mesa_madera", "id": "m", "x": 0, "y": 0, "w": 1.1, "d": 0.9, "color": "#8c6448", "alto": 0.7},
          {"pieza": "tablero", "sobre": "m", "x": 0.02, "y": 0.06, "giro": 8},
          {"pieza": "radio", "sobre": "m", "x": -0.22, "y": -0.32, "giro": 12},
          {"pieza": "vela", "sobre": "m", "x": 0.28, "y": -0.28},
          {"pieza": "cafe", "sobre": "m", "x": 0.42, "y": 0.12},
          {"pieza": "cafe", "sobre": "m", "x": -0.42, "y": 0.2},
          {"pieza": "cenicero", "sobre": "m", "x": 0.4, "y": -0.1, "n": 3},
          {"pieza": "cajetilla", "sobre": "m", "x": 0.42, "y": 0.34, "giro": 30, "color": "#d84838", "tinta": "#fff0d0", "letrero": "FARO"},
          {"pieza": "cables", "x": 0, "y": -14, "w": 40, "h": 7}
        ]
      },
      "fruteria": {
        "suelo": "losas",
        "color": "#a88c74",
        "hora": "atardecer",
        "piezas": [
          {
            "pieza": "escaparate", "x": -0.8, "y": -3.4, "w": 4.6,
            "d": 5,
            "h": 4.4,
            "color": "#b89878",
            "textura": "yeso",
            "letrero": "FRUTAS DON TEO",
            "puerta": true,
            "acento": "#ffc870"
          },
          {"pieza": "toldo", "x": -0.8, "y": -0.88, "w": 4.6, "d": 1.7, "h": 2.12},
          {"pieza": "cajon_fruta", "x": -1.7, "y": -0.1, "z": 0.35, "diseno": "naranja", "letrero": "$900"},
          {"pieza": "cajon_fruta", "x": -1.0, "y": -0.1, "z": 0.35, "diseno": "tomate"},
          {"pieza": "cajon_fruta", "x": -0.3, "y": -0.1, "z": 0.35, "diseno": "durazno", "letrero": "$1200"},
          {"pieza": "cajon_fruta", "x": -1.35, "y": -0.1, "w": 2, "h": 0.33, "n": 0},
          {"pieza": "cajon_fruta", "x": -0.95, "y": 0.62, "w": 1.1, "d": 0.75, "h": 0.32, "diseno": "sandia", "n": 9, "letrero": "$3000"},
          {"pieza": "cajon_fruta", "x": 0.35, "y": 0.5, "diseno": "limon"},
          {"pieza": "cajon_fruta", "x": -2.1, "y": 0.6, "diseno": "calabacin", "n": 24},
          {"pieza": "fruta", "x": -1.75, "y": 1.2, "diseno": "sandia"},
          {"pieza": "pasto_alto", "x": -0.4, "y": 2.4, "w": 3},
          {"pieza": "pasto_alto", "x": -2.8, "y": 2.1, "w": 2}
        ],
        "luces": [{"tipo": "foco", "x": -0.6, "y": 0.4, "z": 2.45, "hacia": [-0.8, 0.1, 0], "angulo": 110, "color": "#ffb050", "fuerza": 1.1, "borde": 0.7, "radio": 5}]
      }
    },
    "escenas": [
      {
        "dur": 4.4,
        "mundo": "botellas",
        "acabado": "callejon",
        "camara": {"ojo": [-0.2, 0.06, 1.12], "mira": [0.045, -0.7, 0.83], "lente": 1.9, "a": {"ojo": [-0.12, 0.02, 1.08], "mira": [0.05, -0.7, 0.83]}}
      },
      {
        "dur": 4.4,
        "mundo": "ventana",
        "camara": {"ojo": [-0.06, -0.02, 0.99], "mira": [0.05, -1.0, 0.98], "lente": 2.6, "a": {"ojo": [0.02, -0.08, 0.97], "mira": [0.05, -1.0, 0.98]}}
      },
      {
        "dur": 4.4,
        "mundo": "garajes",
        "camara": {"ojo": [0.4, 1.35, 1.6], "mira": [-0.05, -1.0, 0.72], "lente": 2.6, "a": {"ojo": [-0.2, 1.25, 1.55], "mira": [0.02, -1.0, 0.75]}}
      },
      {
        "dur": 4.4,
        "mundo": "fruteria",
        "camara": {"ojo": [0.6, 5.9, 1.5], "mira": [-0.75, -0.8, 1.6], "lente": 2.8, "a": {"ojo": [0.1, 5.4, 1.45], "mira": [-0.8, -0.8, 1.6]}}
      }
    ]
  },
  {
    "titulo": "Carretera dormida",
    "formato": "9:16",
    "acabado": {"base": "nostalgia", "aberracion": 0.2, "grano": 0.14},
    "musica": {"tema": "noche", "vol": 0.5},
    "mundos": {
      "ruta": {
        "suelo": "tierra",
        "color": "#4c4038",
        "hora": "noche_azul",
        "calles": [{"eje": "y", "en": 0, "ancho": 8, "acera": false, "suelo": "asfalto_roto", "color": "#6c6c78"}],
        "piezas": [
          {"pieza": "valla_publicitaria", "x": 6.6, "y": -9, "giro": 14, "w": 6, "letrero": "CAFÉ LUNA", "texto": "A 5 KM", "z0": 3.4},
          {"pieza": "poste_luz", "x": -5.2, "y": -3, "giro": 270},
          {"pieza": "poste_luz", "x": -5.2, "y": -26, "giro": 270},
          {"pieza": "cables", "x": -5.4, "y": -14, "giro": 90, "w": 60, "h": 6.4},
          {"pieza": "auto", "x": 2, "y": -5, "giro": 90, "color": "#7c2c28"},
          {"pieza": "pasto_alto", "x": 5, "y": -2, "w": 3, "color": "#5c6c48"},
          {"pieza": "pasto_alto", "x": -6, "y": 0.5, "w": 3, "color": "#5c6c48"}
        ],
        "zonas": [{"tipo": "pradera", "x": 6, "y": -40, "w": 24, "d": 38, "densidad": 0.4}],
        "cielo": {"montanas": 1, "estrellas": 1.4}
      },
      "cruce": {
        "suelo": "asfalto_roto",
        "color": "#5c5c6c",
        "hora": "noche_morada",
        "mojado": 0.9,
        "piezas": [
          {"pieza": "semaforo_colgante", "x": -0.8, "y": 2.2, "h": 3.4, "luz": "rojo", "giro": 12},
          {"pieza": "cortina_local", "x": -3.6, "y": -7, "w": 4.4, "h": 5, "letrero": "BILLARES"},
          {"pieza": "cortina_local", "x": 1.4, "y": -7, "w": 5, "h": 5, "letrero": "CAFÉ LUNA", "textura": "ladrillo_viejo", "acento": "#6c4c5c"},
          {"pieza": "figura_neon", "x": 2.6, "y": -6.4, "z0": 4.4, "w": 1.5, "h": 1.5, "diseno": "taza"},
          {"pieza": "figura_neon", "x": -3.6, "y": -6.4, "z0": 4.3, "w": 1.3, "h": 1.3, "diseno": "copa", "color": "#40e0ff", "color2": "#ff9040"},
          {"pieza": "bloque_pisos", "x": 0, "y": -26, "h": 30, "w": 40, "color": "#7c6c94"}
        ]
      },
      "salon": {
        "suelo": "damero",
        "hora": "oscuro",
        "piezas": [
          {"pieza": "cortinas", "x": 0, "y": -2.4, "w": 7, "h": 3.4, "color": "#1c6458"},
          {"pieza": "cortinas", "x": -3, "y": 0, "giro": 90, "w": 5, "h": 3.4, "color": "#1c6458"},
          {"pieza": "cortinas", "x": 3, "y": 0, "giro": 270, "w": 5, "h": 3.4, "color": "#1c6458"},
          {"pieza": "sillon", "x": -1.05, "y": -1.1, "giro": 326, "color": "#c08038"},
          {"pieza": "sillon", "x": 1.05, "y": -1.1, "giro": 34, "color": "#c08038"},
          {"pieza": "lampara", "x": 0, "y": -1.9},
          {"pieza": "mesa_madera", "id": "t", "x": 0, "y": -0.7, "w": 0.55, "d": 0.55, "alto": 0.5},
          {"pieza": "cafe", "sobre": "t"}
        ],
        "luces": [{"tipo": "foco", "x": 0, "y": 1.6, "z": 4.2, "hacia": [0, -1.2, 0], "angulo": 62, "color": "#ffd8b0", "fuerza": 2.4, "borde": 0.5, "haz": 0.12}],
        "color": "#e8dcc8"
      },
      "cafeteria": {
        "suelo": "nada",
        "hora": "cuarto_calido",
        "piezas": [
          {"pieza": "cuarto", "w": 7, "d": 5, "h": 3, "textura": "azulejo_sucio", "color": "#b8c8b0", "suelo": "damero", "acento": "#e0dccc"},
          {"pieza": "ventana_noche", "x": -0.4, "y": -2.45, "w": 2.6, "h": 1.4, "z0": 1.1, "diseno": "ciudad", "color": "#a83c30"},
          {"pieza": "mesa_madera", "id": "b", "x": -0.4, "y": -1.5, "w": 1.3, "d": 0.75, "textura": "cuero", "color": "#d8d0bc"},
          {"pieza": "sillon", "x": -1.75, "y": -1.5, "giro": 270, "w": 1.1},
          {"pieza": "sillon", "x": 0.95, "y": -1.5, "giro": 90, "w": 1.1},
          {"pieza": "cafetera", "sobre": "b", "x": -0.2, "y": -0.1, "acento": "#e87820"},
          {"pieza": "donas", "sobre": "b", "x": 0.2, "y": 0.08},
          {"pieza": "cafe", "sobre": "b", "x": -0.38, "y": 0.14},
          {"pieza": "lampara_techo", "x": -0.4, "y": -1.5, "h": 3, "largo": 1.05, "color": "#a83028"}
        ]
      },
      "monte": {
        "suelo": "pasto",
        "color": "#4c6450",
        "hora": "gris_frio",
        "piezas": [
          {"pieza": "caida_agua", "x": 1.4, "y": -9, "h": 8, "w": 3.4},
          {"pieza": "abeto", "x": -3, "y": -3, "alto": 8},
          {"pieza": "abeto", "x": -5.4, "y": -7, "alto": 10, "semilla": 2},
          {"pieza": "abeto", "x": 5.6, "y": -5, "alto": 9, "semilla": 3},
          {"pieza": "abeto", "x": -1.4, "y": -12, "alto": 11, "semilla": 4},
          {"pieza": "abeto", "x": 7.5, "y": -11, "alto": 12, "semilla": 5},
          {"pieza": "abeto", "x": -9, "y": -12, "alto": 12, "semilla": 6},
          {"pieza": "abeto", "x": 4, "y": -15, "alto": 14, "semilla": 7},
          {"pieza": "abeto", "x": -6, "y": -18, "alto": 14, "semilla": 8},
          {"pieza": "pasto_alto", "x": -1, "y": 0.6, "w": 3, "color": "#7c946c"},
          {"pieza": "pasto_alto", "x": 2.4, "y": 0, "w": 3, "color": "#7c946c"}
        ]
      }
    },
    "escenas": [
      {"dur": 3.4, "mundo": "ruta", "camara": {"ojo": [-1.4, 7, 1.4], "mira": [3.7, -6, 3], "lente": 3, "a": {"ojo": [-1.2, 5.6, 1.4], "mira": [3.7, -6, 3]}}},
      {"dur": 3.2, "mundo": "cruce", "clima": "lluvia", "camara": {"ojo": [1.4, 7, 1.7], "mira": [-0.4, -3, 3.5], "lente": 2.8}},
      {"dur": 3.4, "mundo": "salon", "camara": {"ojo": [0, 3.2, 1.35], "mira": [0, -1.6, 1.0], "lente": 2.8, "a": {"ojo": [0, 2.6, 1.3], "mira": [0, -1.6, 1.0]}}},
      {
        "dur": 3.6,
        "mundo": "cafeteria",
        "acabado": "calido",
        "camara": {"ojo": [0.35, 0.35, 1.35], "mira": [-0.42, -1.75, 0.95], "lente": 2.8, "a": {"ojo": [0.05, 0.2, 1.3], "mira": [-0.42, -1.75, 0.95]}}
      },
      {"dur": 3.6, "mundo": "monte", "acabado": {"base": "cinta", "cinta": 0.35, "brillo": 1.15}, "camara": {"ojo": [-1.2, 6, 1.5], "mira": [0.6, -6, 3.6], "lente": 2.8}}
    ]
  },
  {
    "titulo": "El hombre de la orilla",
    "formato": "9:16",
    "acabado": "gris",
    "letra": "maquina",
    "subtitulado": "cine",
    "consola": {"resolucion": 270},
    "sonido": true,
    "musica": {"tema": "triste", "vol": 0.3},
    "reparto": {
      "dario": {
        "nombre": "Darío",
        "estilo": "realista",
        "pelo": "rapado",
        "colorPelo": "#2c2018",
        "piel": "#d0a080",
        "complexion": "fuerte",
        "ropa": "sin_camisa",
        "collar": "#e0dcd0",
        "pantalon": "#3a3c44"
      }
    },
    "mundos": {
      "orilla": {
        "suelo": "arena",
        "color": "#a89c84",
        "hora": "gris_frio",
        "piezas": [{"pieza": "palma", "x": -2.6, "y": -4.5, "alto": 5}, {"pieza": "palma", "x": 3.4, "y": -7, "alto": 6}, {"pieza": "palma", "x": -5.5, "y": -9, "alto": 7}],
        "luces": [{"tipo": "foco", "x": -2.4, "y": 2.0, "z": 3, "hacia": [0, 0, 1.35], "angulo": 50, "color": "#ffffff", "fuerza": 1.15, "borde": 0.7}],
        "cielo": {"arriba": "#30343a", "horizonte": "#7c8488", "nubes": 0.9, "montanas": 0.5}
      }
    },
    "escenas": [
      {
        "mundo": "orilla",
        "cola": 0.4,
        "dice": [{"quien": "dario", "ver": "sub", "texto": "Yo vine por un fin de semana. Traje dos camisas y un libro prestado."}],
        "actores": [{"id": "dario", "accion": "explica"}],
        "camara": {"sigue": "dario", "vista": "frente", "ancho": 1.0, "desfase": [0, 0, -0.1], "lente": 2.2, "mano": 0.5}
      },
      {
        "mundo": "orilla",
        "cola": 0.6,
        "dice": [{"quien": "dario", "ver": "sub", "cara": "triste", "texto": "Las camisas se las llevó el viento. El libro todavía no lo termino."}],
        "actores": [{"id": "dario", "accion": [[0, "yo"], [3, "explica"]], "cara": "triste"}],
        "camara": {"sigue": "dario", "vista": "trescuartos", "giro": 24, "ancho": 0.8, "lente": 2.2, "mano": 0.5, "desfase": [0, 0, -0.16]}
      }
    ]
  },
  {
    "titulo": "La rata y la tele", "formato": "9:16", "acabado": {"base": "pesadilla", "brillo": 1.45, "contraste": 1.12, "vineta": 0.45},
    "musica": {"tema": "terror", "vol": 0.4},
    "pantallas": {
      "la_sala": {
        "mundo": "sala",
        "actores": [{"pieza": "rata", "x": -0.45, "y": 0.2, "giro": 272, "escala": 2}],
        "camara": {"ojo": [-1.7, -1.6, 1.9], "mira": [0.2, 0.3, 0.1], "lente": 2.8},
        "filtro": "verde",
        "dur": 6
      }
    },
    "mundos": {
      "sala": {
        "suelo": "nada",
        "color": "#6c5444",
        "hora": "oscuro",
        "piezas": [
          {"pieza": "cuarto", "w": 4.6, "d": 4.4, "h": 2.7, "textura": "yeso", "color": "#7c7468", "suelo": "madera_vieja", "acento": "#7c5c44"},
          {"pieza": "sillon", "x": 0.75, "y": -0.5, "giro": 38, "color": "#a82420"},
          {"pieza": "cajonera", "id": "c", "x": -0.7, "y": -1.7, "w": 0.9, "alto": 0.55},
          {"pieza": "televisor", "sobre": "c", "muestra": "la_sala", "vela": true, "luz": 2.6},
          {"pieza": "poster", "x": 0.7, "y": -2.18, "diseno": "ojo"},
          {"pieza": "bolsas_basura", "x": -1.8, "y": -1.3, "n": 2}
        ],
        "luces": [{"tipo": "foco", "x": -1.4, "y": 1.8, "z": 2.6, "hacia": [0.45, -0.5, 0.2], "angulo": 50, "color": "#ffd8a0", "fuerza": 2.4, "borde": 0.25, "titila": 0.3}, {"tipo": "foco", "x": 1.7, "y": 1.8, "z": 2.5, "hacia": [-0.8, -1.8, 0.6], "angulo": 80, "color": "#7c98e8", "fuerza": 1.5, "borde": 0.8}]
      }
    },
    "escenas": [
      {
        "dur": 4,
        "mundo": "sala",
        "actores": [{"pieza": "rata", "ruta": [[-1.0, 1.3], [0.1, 0.75], [0.35, 0.35]], "vel": 0.7, "escala": 1.6}],
        "camara": {"ojo": [-0.5, 2.1, 0.85], "mira": [0.35, -0.8, 0.62], "lente": 2.8}
      },
      {
        "dur": 3.4,
        "mundo": "sala",
        "actores": [{"pieza": "rata", "x": -0.45, "y": 0.0, "giro": 272, "escala": 1.6}],
        "camara": {"ojo": [-0.3, 0.75, 0.35], "mira": [-0.72, -1.4, 0.72], "lente": 2.4}
      },
      {
        "dur": 3.4,
        "mundo": "sala",
        "actores": [{"pieza": "rata", "x": -0.45, "y": 0.0, "giro": 272, "escala": 1.6}],
        "camara": {"ojo": [-0.66, -0.55, 0.88], "mira": [-0.74, -1.7, 0.86], "lente": 2, "a": {"ojo": [-0.72, -1.0, 0.88], "mira": [-0.74, -1.7, 0.86]}},
        "textos": [{"estilo": "fin", "texto": "TE VE", "desde": 1.6}]
      }
    ]
  },
  {
    "titulo": "Desayuno con viento",
    "formato": "9:16",
    "acabado": "pintado",
    "musica": {"tema": "pueblo", "vol": 0.35},
    "mundos": {
      "cocina": {
        "suelo": "nada",
        "hora": "manana",
        "piezas": [
          {"pieza": "cuarto", "w": 4.2, "d": 3.6, "h": 2.6, "textura": "yeso", "color": "#e8c480", "suelo": "madera_vieja", "acento": "#a86c40"},
          {"pieza": "ventana_sol", "x": 0.75, "y": -1.74},
          {"pieza": "cortina_viento", "x": 0.12, "y": -1.55, "w": 0.7},
          {"pieza": "cortina_viento", "x": 1.45, "y": -1.55, "w": 0.55},
          {"pieza": "mesa_mantel", "id": "m", "x": 0.8, "y": -1.1, "w": 1.4},
          {"pieza": "florero", "sobre": "m", "x": 0, "y": -0.12},
          {"pieza": "cafe", "sobre": "m", "x": 0.35, "y": 0.12},
          {"pieza": "donas", "sobre": "m", "x": -0.4, "y": 0.08},
          {"pieza": "fruta", "sobre": "m", "x": 0.2, "y": 0.2, "diseno": "durazno", "n": 3},
          {"pieza": "silla", "x": 0.15, "y": -0.35, "giro": 165},
          {"pieza": "taburete", "x": 1.0, "y": -0.2},
          {"pieza": "cocina", "id": "c", "x": -1.1, "y": -1.45, "activa": true},
          {"pieza": "olla", "sobre": "c", "x": -0.14, "y": 0.13},
          {"pieza": "cafetera", "sobre": "c", "x": 0.14, "y": -0.13},
          {"pieza": "gabinete", "id": "g", "x": -1.75, "y": -1.45, "w": 0.7, "color": "#a86c34", "agua": false},
          {"pieza": "alacena", "x": -1.0, "y": -1.62, "w": 1.0, "color": "#a8682c"},
          {"pieza": "poster", "x": -0.2, "y": -1.78, "z0": 1.45, "w": 0.3, "h": 0.4, "diseno": "sol"},
          {"pieza": "tapete", "x": -0.7, "y": 0.1, "w": 1.3, "d": 0.8, "color": "#a86c5c"}
        ]
      }
    },
    "escenas": [
      {
        "dur": 5,
        "mundo": "cocina",
        "camara": {"ojo": [-0.9, 1.55, 1.35], "mira": [0.45, -1.4, 1.1], "lente": 2.8, "a": {"ojo": [-0.6, 1.4, 1.3], "mira": [0.45, -1.4, 1.1]}},
        "sonidos": [{"tipo": "viento", "en": 0, "vol": 0.3}]
      },
      {"dur": 4, "mundo": "cocina", "camara": {"ojo": [-0.35, 0.9, 1.35], "mira": [-1.05, -1.4, 1.05], "lente": 2.6}},
      {
        "dur": 4,
        "mundo": "cocina",
        "camara": {"ojo": [0.3, 0.05, 1.15], "mira": [0.85, -1.4, 1.0], "lente": 2.4, "a": {"ojo": [0.45, -0.02, 1.12], "mira": [0.85, -1.4, 1.0]}}
      }
    ]
  },
  {
    "titulo": "Vecinos nuevos",
    "formato": "9:16",
    "acabado": "pesadilla",
    "letra": "maquina",
    "subtitulado": "cine",
    "musica": {"tema": "misterio", "vol": 0.35},
    "reparto": {"uno": {"raza": "esqueleto", "estilo": "realista"}, "dos": {"raza": "esqueleto", "estilo": "realista"}, "tres": {"raza": "esqueleto", "estilo": "realista"}},
    "mundos": {
      "pasillo": {
        "suelo": "nada",
        "hora": "oscuro",
        "piezas": [
          {"pieza": "cuarto", "w": 2.5, "d": 14, "h": 2.6, "textura": "yeso", "color": "#b0a88c", "suelo": "alfombra_hotel", "acento": "#8c94c0"},
          {"pieza": "puerta_vieja", "x": 0, "y": -6.95, "numero": 13},
          {"pieza": "puerta_vieja", "x": -1.2, "y": -4, "giro": -90, "numero": 9},
          {"pieza": "puerta_vieja", "x": -1.2, "y": 0, "giro": -90, "numero": 7},
          {"pieza": "puerta_vieja", "x": -1.2, "y": 4, "giro": -90, "numero": 5},
          {"pieza": "puerta_vieja", "x": 1.2, "y": -2, "giro": 90, "numero": 10},
          {"pieza": "puerta_vieja", "x": 1.2, "y": 2, "giro": 90, "numero": 8},
          {
            "pieza": "aviso",
            "x": -1.23,
            "y": -2,
            "giro": -90,
            "letrero": "SALIDA",
            "hacia": "derecha",
            "color": "#f8f0f0",
            "tinta": "#e01828",
            "luz": "#ff2030",
            "w": 0.6,
            "h": 0.36,
            "z0": 1.8
          },
          {
            "pieza": "aviso",
            "x": 1.23,
            "y": 0,
            "giro": 90,
            "letrero": "SALIDA",
            "hacia": "izquierda",
            "tinta": "#e01828",
            "luz": "#ff2030",
            "w": 0.6,
            "h": 0.36,
            "z0": 1.8
          },
          {"pieza": "rejilla_aire", "x": -1.23, "y": 1.6, "giro": -90},
          {"pieza": "basura", "x": -0.9, "y": -5}
        ],
        "luces": [
          {"tipo": "foco", "x": 0, "y": -5.4, "z": 2.5, "hacia": [0, -6.6, 1], "angulo": 110, "color": "#40ff90", "fuerza": 2.2, "radio": 5},
          {"tipo": "foco", "x": 0, "y": 3.4, "z": 2.55, "hacia": [0, 3, 0], "angulo": 120, "color": "#c8ffd8", "fuerza": 1.6, "radio": 5, "titila": 0.4}
        ]
      }
    },
    "escenas": [
      {
        "dur": 3.6,
        "mundo": "pasillo",
        "camara": {"ojo": [0, 6.2, 1.5], "mira": [0, -6, 1.15], "lente": 2.8, "a": {"ojo": [0, 4.6, 1.5], "mira": [0, -6, 1.15]}},
        "textos": [{"estilo": "lugar", "texto": "Piso 13", "sub": "No hay piso 13", "desde": 0.5, "hasta": 3.3}]
      },
      {
        "dur": 3,
        "mundo": "pasillo",
        "actores": [
          {"id": "uno", "ruta": [[0, 2.5], [0, -3]], "vel": 1.3},
          {"id": "dos", "ruta": [[-0.55, 3.4], [-0.55, -2]], "vel": 1.3},
          {"id": "tres", "ruta": [[0.55, 3.3], [0.55, -2]], "vel": 1.3}
        ],
        "camara": {"ojo": [0.7, -1.6, 1.15], "mira": [-0.1, 2.4, 1.25], "lente": 2.6},
        "bandas": 0.16
      },
      {
        "mundo": "pasillo",
        "acabado": "mirilla",
        "filtro": "verde",
        "dice": [
          {"quien": "uno", "ver": "sub", "cara": "feliz", "texto": "Buenas noches. Somos los del catorce."},
          {"quien": "uno", "ver": "sub", "cara": "feliz", "texto": "¿Nos presta una taza de azúcar?"}
        ],
        "cola": 0.6,
        "actores": [
          {"id": "uno", "x": 0, "y": -5.72, "giro": 270, "accion": [[0, "quieto"], [2.4, "explica"]]},
          {"id": "dos", "x": -0.6, "y": -5, "giro": 280},
          {"id": "tres", "x": 0.6, "y": -4.9, "giro": 260}
        ],
        "luces": [{"tipo": "foco", "x": 0.3, "y": -6.6, "z": 2.1, "hacia": [0, -5.2, 1.5], "angulo": 80, "color": "#e8fff0", "fuerza": 1.1, "radio": 5}],
        "camara": {"ojo": [0, -6.75, 1.66], "mira": [0, -5.0, 1.66], "lente": 3}
      }
    ]
  },
  {
    "titulo": "Lavandería de medianoche",
    "formato": "9:16",
    "acabado": "nostalgia",
    "musica": {"tema": "noche", "vol": 0.4},
    "mundos": {
      "lavanderia": {
        "suelo": "nada",
        "hora": "noche_azul",
        "piezas": [
          {"pieza": "cuarto", "w": 8, "d": 6, "h": 2.8, "textura": "yeso", "color": "#b8b0c8", "suelo": "granito", "acento": "#b0a8b8"},
          {"pieza": "lavadora", "x": 2.5, "y": -2.4, "giro": 90, "id": "l0", "activa": false, "semilla": 1},
          {"pieza": "lavadora", "x": 2.5, "y": -1.68, "giro": 90, "id": "l1", "activa": true, "semilla": 2},
          {"pieza": "lavadora", "x": 2.5, "y": -0.96, "giro": 90, "id": "l2", "activa": false, "semilla": 3},
          {"pieza": "lavadora", "x": 2.5, "y": -0.23999999999999977, "giro": 90, "id": "l3", "activa": true, "semilla": 4},
          {"pieza": "lavadora", "x": 2.5, "y": 0.48, "giro": 90, "id": "l4", "activa": false, "semilla": 5},
          {"pieza": "ventana_noche", "x": -1.2, "y": -2.95, "w": 4.4, "h": 2.0, "z0": 0.4, "diseno": "ciudad", "color": "#24242c"},
          {"pieza": "aviso_neon", "x": -1.4, "y": -2.85, "w": 1.6, "h": 0.26, "z0": 1.1, "letrero": "MOTEL"},
          {"pieza": "ventanal", "x": -1.2, "y": -2.8, "w": 4.4, "h": 2.5, "agua": true},
          {"pieza": "maquina_snacks", "x": -3.3, "y": -0.6, "giro": -90},
          {"pieza": "aviso", "x": -3.96, "y": 0.9, "giro": -90, "w": 0.7, "h": 0.6, "z0": 1.4},
          {"pieza": "maceta", "x": -3.3, "y": -2.2, "alto": 1.2},
          {"pieza": "cesta_ropa", "x": 0.6, "y": -0.6, "giro": 20},
          {"pieza": "ropa_suelta", "x": -0.3, "y": -0.2},
          {"pieza": "ropa_suelta", "x": 1.2, "y": 0.3, "color": "#5c4c9c"},
          {"pieza": "revista", "sobre": "l2", "x": 0},
          {"pieza": "tubo_luz", "x": 0.6, "y": -0.4, "h": 2.78, "w": 1.6},
          {"pieza": "tubo_luz", "x": -2.4, "y": 0.6, "h": 2.78, "w": 1.6, "titila": 0.6}
        ]
      },
      "cuarto": {
        "suelo": "nada",
        "hora": "cuarto_azul",
        "piezas": [
          {"pieza": "cuarto", "w": 4.4, "d": 4, "h": 2.6, "textura": "yeso", "color": "#8c78b0", "suelo": "tablas", "acento": "#6c5c7c"},
          {"pieza": "cajonera", "id": "c", "x": -0.2, "y": -1.65, "color": "#5c3c34"},
          {"pieza": "televisor", "id": "t", "sobre": "c", "muestra": "rebota", "texto": "PAUSA", "color": "#a8a8b4"},
          {"pieza": "poster", "x": -1.5, "y": -1.98, "diseno": "robot", "w": 0.7, "h": 1},
          {"pieza": "poster", "x": 1.3, "y": -1.98, "diseno": "carro", "w": 0.7, "h": 1, "z0": 1.2},
          {"pieza": "lampara_lava", "x": 0.32, "y": 0, "sobre": "c"},
          {"pieza": "videoconsola", "x": 0.4, "y": -0.75},
          {"pieza": "tapete", "x": 0, "y": 0.1, "w": 2.2, "d": 1.5, "color": "#3c3468", "acento": "#7c5cc0"},
          {"pieza": "cubo_puzle", "x": -0.45, "y": 0.35, "z": 0.037},
          {"pieza": "estuche", "x": 0.55, "y": 0.4, "giro": 25, "z": 0.037, "semilla": 5},
          {"pieza": "burbuja", "x": 0.05, "y": 0.1, "dentro": "celular_tapa", "color": "#5060ff", "radio": 0.3, "alto": 0.45},
          {"pieza": "cesta_ropa", "x": -1.6, "y": -0.7, "giro": 80}
        ],
        "luces": [
          {
            "tipo": "foco",
            "x": 2,
            "y": 1.6,
            "z": 2.4,
            "hacia": [-1.2, -1.9, 1.2],
            "angulo": 42,
            "color": "#7060f0",
            "fuerza": 1.8,
            "forma": "persiana",
            "borde": 0.1,
            "radio": 9
          }
        ]
      }
    },
    "escenas": [
      {
        "dur": 4,
        "mundo": "lavanderia",
        "actores": [{"pieza": "gato", "color": "#18181c", "color2": "#f0f0f0", "x": 2.45, "y": -0.95, "z": 1.02, "giro": 200, "accion": "sienta"}],
        "camara": {"ojo": [-0.9, 2.5, 1.4], "mira": [1.2, -1.4, 0.95], "lente": 2.9, "a": {"ojo": [-0.5, 2.2, 1.4], "mira": [1.2, -1.4, 0.95]}},
        "sonidos": [{"tipo": "lluvia", "en": 0, "vol": 0.35}]
      },
      {"dur": 3.4, "mundo": "lavanderia", "camara": {"ojo": [-1.3, 0.8, 1.35], "mira": [-3.4, -0.8, 1.05], "lente": 2.8}},
      {
        "dur": 3.4,
        "mundo": "lavanderia",
        "camara": {"ojo": [-1.8, -0.3, 1.3], "mira": [-1.4, -2.9, 1.25], "lente": 2.6, "a": {"ojo": [-1.5, -0.3, 1.3], "mira": [-1.4, -2.9, 1.25]}}
      },
      {
        "dur": 4.2,
        "mundo": "cuarto",
        "camara": {"ojo": [0.15, 1.75, 0.95], "mira": [-0.05, -1.5, 0.8], "lente": 2.8, "a": {"ojo": [0.05, 1.4, 0.9], "mira": [-0.05, -1.5, 0.8]}},
        "textos": [{"estilo": "pulsa", "texto": "PULSA {a} PARA CONTESTAR", "desde": 1}]
      }
    ]
  },
  {
    "titulo": "Azotea",
    "formato": "9:16",
    "acabado": {"base": "nostalgia", "grano": 0.25},
    "musica": {"tema": "noche", "vol": 0.45},
    "mundos": {
      "azotea": {
        "suelo": "concreto",
        "color": "#6c6478",
        "hora": "noche_morada",
        "cielo": {"luna": true, "estrellas": 1.4},
        "piezas": [
          {"pieza": "techo_zinc", "x": 0.4, "y": -2.4, "w": 5, "d": 2.2, "h": 2.3},
          {"pieza": "muro", "x": 0.4, "y": -3.4, "w": 5, "d": 0.2, "h": 2.3},
          {"pieza": "tendedero", "x": 0.2, "y": -1.4, "w": 3.4},
          {"pieza": "aire_exterior", "x": -2.4, "y": -2.2, "z0": 0.1},
          {"pieza": "maceta", "x": 2.1, "y": -1.2, "alto": 0.8},
          {"pieza": "maceta", "x": 2.6, "y": -0.8, "alto": 0.6, "color": "#5c7c9c"},
          {"pieza": "baranda", "x": 0, "y": 0.6, "w": 7},
          {"pieza": "antena_tv", "x": 3.2, "y": -2.6, "alto": 3.6},
          {"pieza": "ventilador_mesa", "x": -1.1, "y": -0.8},
          {"pieza": "bloque_pisos", "x": -14, "y": -22, "h": 21},
          {"pieza": "bloque_pisos", "x": 12, "y": -26, "h": 27, "color": "#7c7c94"},
          {"pieza": "cables", "x": 0, "y": -6, "w": 30, "h": 5}
        ],
        "luces": [
          {"tipo": "foco", "x": -1.5, "y": 3.5, "z": 5, "hacia": [0.3, -1.6, 1], "angulo": 50, "color": "#c0a8ff", "fuerza": 1.8, "radio": 11},
          {"tipo": "foco", "x": 1, "y": -2.6, "z": 2.2, "hacia": [0.6, -1.6, 0], "angulo": 110, "color": "#ffd8a0", "fuerza": 1.6, "radio": 4}
        ]
      },
      "callejon": {
        "suelo": "asfalto_roto",
        "color": "#5c5868",
        "hora": "noche_morada",
        "mojado": 0.5,
        "cielo": {"luna": true},
        "piezas": [
          {"pieza": "muro", "x": -3, "y": -4, "w": 0.4, "d": 12, "h": 6},
          {"pieza": "muro", "x": 3.2, "y": -4, "w": 0.4, "d": 12, "h": 5},
          {"pieza": "bloque_pisos", "x": 0, "y": -17, "h": 21, "w": 16},
          {"pieza": "aire_exterior", "x": -2.6, "y": -2, "z0": 2.6, "giro": -90},
          {"pieza": "aire_exterior", "x": -2.6, "y": -4.5, "z0": 3.6, "giro": -90},
          {"pieza": "aire_exterior", "x": 2.85, "y": -3, "z0": 2.2, "giro": 90},
          {"pieza": "caneca_fuego", "x": -1.7, "y": -2.4},
          {"pieza": "bolsas_basura", "x": 1.9, "y": -1.6, "n": 5},
          {"pieza": "basurero", "x": 2.5, "y": -3.4},
          {"pieza": "puerta_vieja", "x": 2.98, "y": -1.2, "giro": 90, "color": "#4c5c64"},
          {"pieza": "poster", "x": -2.78, "y": -0.8, "giro": -90, "diseno": "ojo", "w": 0.9, "h": 1.2},
          {
            "pieza": "valla_publicitaria",
            "x": 0.6,
            "y": -10,
            "z0": 6.4,
            "w": 5,
            "h": 2.4,
            "letrero": "ONDA",
            "texto": "HABLE MAS",
            "color": "#e8ecf4",
            "tinta": "#2850c0"
          }
        ]
      },
      "patio": {
        "suelo": "losas",
        "color": "#8c8494",
        "hora": "noche_morada",
        "cielo": {"luna": true, "estrellas": 1.4},
        "piezas": [
          {"pieza": "combi", "x": 0.3, "y": -3.2, "giro": 12},
          {"pieza": "muro", "x": 0, "y": -6, "w": 16, "d": 0.3, "h": 4},
          {"pieza": "malla", "x": -1.6, "y": -0.6, "w": 3.2, "h": 2.6},
          {"pieza": "malla", "x": 1.6, "y": -0.6, "w": 3.2, "h": 2.6},
          {"pieza": "poste_luz", "x": -3.4, "y": -1.6, "giro": 250},
          {"pieza": "bolsas_basura", "x": 2.8, "y": -4.6}
        ]
      },
      "linea": {
        "suelo": "asfalto",
        "color": "#3c3848",
        "hora": "noche_morada",
        "cielo": {"estrellas": 1.4},
        "piezas": [
          {"pieza": "viaducto", "x": 0, "y": -12, "h": 5},
          {"pieza": "cables", "x": -2, "y": -4, "w": 30, "h": 5.6},
          {"pieza": "poste", "x": -3.6, "y": -4},
          {"pieza": "bloque_pisos", "x": 8, "y": -30, "h": 27},
          {"pieza": "bloque_pisos", "x": -16, "y": -34, "h": 21},
          {"pieza": "poste_luz", "x": 3.4, "y": -6, "giro": 160}
        ]
      }
    },
    "escenas": [
      {"dur": 4, "mundo": "azotea", "camara": {"ojo": [-1.6, 3.6, 3.1], "mira": [0.5, -2.2, 1.5], "lente": 2.8, "a": {"ojo": [-1.1, 3.4, 3.0], "mira": [0.5, -2.2, 1.5]}}},
      {"dur": 3.6, "mundo": "callejon", "camara": {"ojo": [0.6, 3.6, 1.3], "mira": [-0.4, -5, 2.9], "lente": 2.9}},
      {
        "dur": 3.4,
        "mundo": "patio",
        "camara": {"ojo": [-1.5, 3.2, 1.3], "mira": [0.4, -3.2, 1.9], "lente": 2.7, "a": {"ojo": [-1.0, 3.2, 1.3], "mira": [0.4, -3.2, 1.9]}}
      },
      {
        "dur": 4.4,
        "mundo": "linea",
        "actores": [
          {"pieza": "vagon", "ruta": [[-30.0, -12, 5], [14.0, -12, 5]], "vel": 10, "color": "#d84820", "acento": "#e8641c"},
          {"pieza": "vagon", "ruta": [[-17.7, -12, 5], [26.3, -12, 5]], "vel": 10, "color": "#d84820", "acento": "#e8641c"},
          {"pieza": "vagon", "ruta": [[-5.399999999999999, -12, 5], [38.6, -12, 5]], "vel": 10, "color": "#d84820", "acento": "#e8641c", "frente": "si"}
        ],
        "camara": {"ojo": [-2, 2, 1.6], "mira": [0, -12, 6.4], "lente": 2.8}
      }
    ]
  },
  {
    "titulo": "El metrónomo",
    "formato": "9:16",
    "acabado": "calido",
    "letra": "maquina",
    "musica": "nada",
    "reparto": {
      "maestra": {
        "nombre": "Maestra Rueda",
        "estilo": "realista",
        "silueta": "curva",
        "edad": "mayor",
        "pelo": "mono",
        "colorPelo": "#a8a4a0",
        "piel": "#c89878",
        "ropa": "camisa",
        "color": "#2c2c38",
        "pantalon": "#24242c",
        "gafas": true
      },
      "leo": {"nombre": "Leo", "estilo": "realista", "pelo": "corto", "colorPelo": "#241810", "piel": "#d8a880", "ropa": "camisa", "color": "#b8c4c8", "pantalon": "#3c3c48"}
    },
    "mundos": {
      "ensayo": {
        "suelo": "nada",
        "hora": "cuarto_calido",
        "piezas": [
          {"pieza": "cuarto", "w": 6, "d": 5, "h": 3, "textura": "panel_madera", "color": "#7c3c24", "suelo": "parquet_viejo"},
          {"pieza": "bateria", "x": -0.6, "y": -0.8},
          {"pieza": "taburete", "x": -0.6, "y": -1.55},
          {"pieza": "aplique", "x": -2.2, "y": -2.42, "z0": 2.0},
          {"pieza": "aplique", "x": 0.6, "y": -2.42, "z0": 2.0},
          {"pieza": "aplique", "x": 2.2, "y": -2.42, "z0": 2.0},
          {"pieza": "silla", "x": 2.2, "y": -1.6, "giro": 200},
          {"pieza": "cuadro", "x": 1.4, "y": -2.42}
        ],
        "luces": [{"tipo": "foco", "x": 0.6, "y": 2.3, "z": 2.8, "hacia": [0.1, -0.8, 1.1], "angulo": 70, "color": "#ffe4bc", "fuerza": 1.9}]
      }
    },
    "escenas": [
      {
        "mundo": "ensayo",
        "cola": 0.3,
        "dice": [{"quien": "maestra", "ver": "sub", "cara": "enojo", "texto": "Otra vez. Desde el compás siete."}],
        "actores": [{"id": "maestra", "x": 1.0, "y": -0.2, "giro": 92, "accion": "explica"}],
        "camara": {"sigue": "maestra", "vista": "frente", "ancho": 1.3, "lente": 2.2}
      },
      {
        "dur": 3.2,
        "mundo": "ensayo",
        "actores": [{"id": "leo", "x": -0.6, "y": -1.5, "giro": 90, "accion": "redobla", "asiento": 0.47, "tiene": "baqueta", "tieneI": "baqueta"}],
        "camara": {"ojo": [-0.2, 1.3, 1.75], "mira": [-0.6, -1.3, 1.05], "lente": 2.5},
        "textos": [{"estilo": "boton", "texto": "{x}", "sub": "PULSA A TIEMPO", "desde": 0.4, "cuando": 2.2}],
        "sonidos": [{"tipo": "cursor", "en": 0.5}, {"tipo": "cursor", "en": 1}, {"tipo": "cursor", "en": 1.5}, {"tipo": "cursor", "en": 2}, {"tipo": "cursor", "en": 2.5}]
      },
      {
        "dur": 5,
        "mundo": "ensayo",
        "actores": [{"id": "leo", "x": -0.6, "y": -1.5, "giro": 90, "accion": "redobla", "asiento": 0.47, "tiene": "baqueta", "tieneI": "baqueta", "cara": "enojo"}],
        "camara": {"ojo": [0.1, -0.1, 1.62], "mira": [-0.52, -1.5, 0.98], "lente": 2.3},
        "textos": [{"estilo": "ritmo", "texto": "¡BIEN!", "notas": [[0.8, "b"], [1.3, "a"], [1.8, "b"], [2.3, "o"], [2.8, "a"], [3.05, "a"], [3.3, "b"], [3.8, "o"], [4.3, "b"]]}],
        "sonidos": [
          {"tipo": "golpe", "en": 0.8, "vol": 0.5},
          {"tipo": "golpe", "en": 1.3, "vol": 0.5},
          {"tipo": "golpe", "en": 1.8, "vol": 0.5},
          {"tipo": "golpe", "en": 2.3, "vol": 0.5},
          {"tipo": "golpe", "en": 2.8, "vol": 0.5},
          {"tipo": "golpe", "en": 3.05, "vol": 0.5},
          {"tipo": "golpe", "en": 3.3, "vol": 0.5},
          {"tipo": "golpe", "en": 3.8, "vol": 0.5},
          {"tipo": "golpe", "en": 4.3, "vol": 0.5}
        ]
      },
      {
        "dur": 4,
        "mundo": "ensayo",
        "bandas": 0.2,
        "actores": [
          {"id": "maestra", "x": 0.35, "y": -1.3, "giro": 200, "mira": "leo", "accion": "cruza", "cara": "picaro"},
          {"id": "leo", "x": -0.45, "y": -1.45, "giro": 20, "mira": "maestra", "cara": "susto"}
        ],
        "camara": {"ojo": [-0.05, 0.35, 1.6], "mira": [-0.05, -1.4, 1.42], "lente": 2.2},
        "textos": [{"estilo": "menu", "texto": "¿Iba rápido o lento?", "tema": "vidrio", "opciones": ["Rápido", "Lento", "No sé"], "elige": 2, "desde": 0.6}]
      }
    ]
  },
  {
    "titulo": "Función sin público",
    "formato": "9:16",
    "acabado": "cinta",
    "letra": "maquina",
    "musica": {"tema": "misterio", "vol": 0.35},
    "reparto": {
      "arle": {
        "estilo": "muneca",
        "pelo": "melena",
        "colorPelo": "#141014",
        "piel": "#f4f0f0",
        "ojos": "#c030e0",
        "maquillaje": "arlequin",
        "sombrero": "cono",
        "colorSombrero": "#e8d8b8",
        "ropa": "arlequin",
        "color": "#e0cdb0",
        "color2": "#2c2028",
        "pantalon": "#d0c0a8",
        "collar": "gorguera",
        "silueta": "curva"
      },
      "vera": {
        "nombre": "Vera",
        "estilo": "muneca",
        "pelo": "largo",
        "colorPelo": "#1c1a28",
        "piel": "#f0ecf4",
        "ojos": "#58b8f0",
        "maquillaje": "gotico",
        "ropa": "camiseta",
        "color": "#1c1a20",
        "pantalon": "#16161c",
        "collar": "#c8c8d0",
        "silueta": "curva",
        "gafas": true
      }
    },
    "mundos": {
      "tablero": {
        "suelo": "damero",
        "color": "#ffffff",
        "hora": "oscuro",
        "cielo": {"arriba": "#000000", "horizonte": "#0818c0"},
        "niebla": {"color": "#0818c0", "de": 10, "a": 34},
        "luces": [{"tipo": "foco", "x": -0.8, "y": 2.6, "z": 2.8, "hacia": [0, 0, 1.2], "angulo": 50, "color": "#fff4e4", "fuerza": 2, "radio": 8}]
      },
      "vacio": {
        "suelo": "nada",
        "hora": "oscuro",
        "piezas": [{"pieza": "mascara", "h": 2.4, "z0": 0.6, "abierto": 1, "fuerza": 1.2}],
        "luces": [{"tipo": "foco", "x": -0.7, "y": 5, "z": 2.6, "hacia": [0, 0, 1.8], "angulo": 50, "color": "#d8d8ff", "fuerza": 2.2, "radio": 11}]
      },
      "estudio": {
        "suelo": "nada",
        "hora": "cuarto_azul",
        "piezas": [
          {"pieza": "cuarto", "w": 5, "d": 4, "h": 2.8, "textura": "concreto", "color": "#4c5478", "suelo": "moqueta", "acento": "#24283c"},
          {"pieza": "silla_estudio", "x": 0.2, "y": -0.6},
          {"pieza": "escritorio", "id": "e", "x": -1.35, "y": 0.1, "giro": -90, "color": "#24283c"},
          {"pieza": "monitor", "sobre": "e", "x": 0, "y": 0, "giro": 0, "muestra": "musica", "color": "#2c2c34"},
          {"pieza": "teclado", "sobre": "e", "x": 0, "y": 0.24, "color": "#3c4054"},
          {"pieza": "lata", "sobre": "e", "x": 0.45, "y": 0.1, "color": "#2850d0"}
        ],
        "luces": [
          {"tipo": "foco", "x": -0.9, "y": 2.2, "z": 2.2, "hacia": [0.2, -0.5, 1.1], "angulo": 56, "color": "#d0dcff", "fuerza": 2.6},
          {"tipo": "foco", "x": 2, "y": -0.6, "z": 2.4, "hacia": [0.2, -0.8, 1], "angulo": 60, "color": "#7030e0", "fuerza": 1.4}
        ]
      }
    },
    "escenas": [
      {
        "dur": 3,
        "mundo": "tablero",
        "actores": [{"id": "arle", "cara": "feliz"}],
        "camara": {"sigue": "arle", "vista": "frente", "ancho": 0.62, "lente": 2.4, "a": {"ancho": 1.5}}
      },
      {
        "dur": 4,
        "mundo": "tablero",
        "actores": [{"id": "arle", "accion": "malabares", "cara": "feliz"}, {"pieza": "pelotas", "x": 0, "y": 0}],
        "camara": {"centro": [0, 0, 1.42], "ancho": 2.0, "giro": 0, "altura": 2, "lente": 2.4}
      },
      {"dur": 3, "mundo": "vacio", "camara": {"ojo": [0, 5.4, 1.8], "mira": [0, 0, 1.8], "lente": 2, "a": {"ojo": [0, 3.6, 1.8], "mira": [0, 0, 1.8]}}},
      {
        "mundo": "estudio",
        "acabado": "monitor",
        "cola": 0.8,
        "dice": [{"quien": "vera", "ver": "sub", "texto": "Esto lo hizo un guion. Nada más que texto."}],
        "actores": [{"id": "vera", "x": 0.2, "y": -0.55, "giro": 90, "accion": "sienta", "asiento": 0.54}],
        "camara": {"ojo": [-0.05, 1.0, 1.35], "mira": [0.12, -0.6, 1.17], "lente": 2.3},
        "textos": [
          {
            "estilo": "panel",
            "texto": "DETRAS DE CAMARA",
            "sub": "FICHA TECNICA",
            "opciones": ["GUION - TEXTO", "CUADROS - NAVEGADOR", "VOZ - LA TUYA"],
            "resalta": [[0.6, 0], [1.6, 1], [2.6, 2]],
            "pos": [540, 250]
          }
        ]
      }
    ]
  },
  {
    "titulo": "Último bus",
    "formato": "9:16",
    "acabado": {"base": "callejon", "saturacion": 0.6, "brillo": 1.5, "sombras": "#0a0e18"},
    "letra": "maquina",
    "musica": "nada",
    "mundos": {
      "parada": {
        "suelo": "asfalto_roto",
        "color": "#4c4c54",
        "hora": "noche_gris",
        "calles": [{"eje": "x", "en": -5, "ancho": 8, "acera": 2.4, "suelo": "asfalto_roto", "color": "#44444c"}],
        "piezas": [
          {"pieza": "viaducto", "x": 0, "y": -15, "h": 5, "color": "#6c6c74"},
          {"pieza": "paradero", "x": -3.0, "y": 0.2, "giro": 14, "letrero": "TODOS|LOS BUSES|VUELVEN"},
          {"pieza": "poste_luz", "x": 2.6, "y": 0.6, "giro": 180},
          {"pieza": "cables", "x": 0, "y": 1, "w": 30, "h": 6},
          {"pieza": "baranda", "x": 4, "y": 0.8, "w": 5, "color": "#5c7488"},
          {"pieza": "arbol_frondoso", "x": -12, "y": -22, "alto": 7, "semilla": 1, "color": "#5c6858"},
          {"pieza": "arbol_frondoso", "x": -7, "y": -22, "alto": 7, "semilla": 2, "color": "#5c6858"},
          {"pieza": "arbol_frondoso", "x": -1, "y": -22, "alto": 7, "semilla": 3, "color": "#5c6858"},
          {"pieza": "arbol_frondoso", "x": 4, "y": -22, "alto": 7, "semilla": 4, "color": "#5c6858"},
          {"pieza": "arbol_frondoso", "x": 9, "y": -22, "alto": 7, "semilla": 5, "color": "#5c6858"},
          {"pieza": "arbol_frondoso", "x": 15, "y": -22, "alto": 7, "semilla": 6, "color": "#5c6858"},
          {"pieza": "bloque_pisos", "x": 16, "y": -40, "h": 15},
          {"pieza": "bolsas_basura", "x": -4.2, "y": 0.6}
        ]
      }
    },
    "escenas": [
      {
        "dur": 8,
        "mundo": "parada",
        "actores": [
          {"pieza": "vagon", "ruta": [[-34.0, -15, 5], [34.0, -15, 5]], "vel": 11},
          {"pieza": "vagon", "ruta": [[-21.8, -15, 5], [46.2, -15, 5]], "vel": 11},
          {"pieza": "vagon", "ruta": [[-9.600000000000001, -15, 5], [58.4, -15, 5]], "vel": 11, "frente": "si"},
          {"pieza": "bus_noche", "ruta": [[-12, -3.2], [16, -3.2]], "desde": 2.6, "vel": 5.5, "letrero": "SUR 13"}
        ],
        "camara": {"ojo": [0.6, 8.4, 2.5], "mira": [-0.2, -6, 2.7], "lente": 2.9, "a": {"ojo": [-0.1, 8.0, 2.5], "mira": [-0.2, -6, 2.7]}},
        "textos": [{"estilo": "lugar", "pos": [540, 1440], "texto": "Ultimo bus", "sub": "Paradero Sur, 11:58 p. m.", "desde": 0.6, "hasta": 7}],
        "sonidos": [{"tipo": "ciudad", "en": 0}, {"tipo": "motor", "en": 2.6}]
      }
    ]
  },
  {
    "titulo": "Elige un disco",
    "formato": "9:16",
    "acabado": {"base": "nostalgia", "saturacion": 1},
    "musica": {"tema": "fiesta", "vol": 0.4},
    "mundos": {
      "rincon": {
        "suelo": "nada",
        "hora": "cuarto",
        "piezas": [
          {"pieza": "cuarto", "w": 4, "d": 3.4, "h": 2.7, "textura": "panel_madera", "color": "#5c3c2c", "suelo": "madera_vieja", "acento": "#6c4430"},
          {"pieza": "cajonera", "id": "c", "x": 0, "y": -1.35, "w": 1.5, "alto": 0.75, "color": "#7c4c28"},
          {"pieza": "televisor", "sobre": "c", "x": -0.12, "w": 0.46, "h": 0.38, "muestra": "juego"},
          {"pieza": "lampara_lava", "sobre": "c", "x": 0.5, "color": "#ff4020", "acento": "#ffb040"},
          {"pieza": "figura_neon", "x": 1.5, "y": -1.6, "z0": 1.9, "w": 0.5, "h": 0.5, "diseno": "palmera", "color": "#50ff80"},
          {"pieza": "poster", "x": -1.0, "y": -1.68, "z0": 1.35, "w": 0.62, "h": 0.88, "diseno": "ovni"},
          {"pieza": "poster", "x": -0.3, "y": -1.68, "z0": 1.65, "w": 0.62, "h": 0.88, "diseno": "sol"},
          {"pieza": "poster", "x": 0.4, "y": -1.68, "z0": 1.4, "w": 0.62, "h": 0.88, "diseno": "gato"},
          {"pieza": "poster", "x": 1.0, "y": -1.68, "z0": 1.75, "w": 0.62, "h": 0.88, "diseno": "ojo"},
          {"pieza": "grabadora", "x": 0, "y": -0.5, "radio": 1.4},
          {"pieza": "tapete", "x": 0.1, "y": 0.35, "w": 1.8, "d": 1},
          {"pieza": "maceta", "x": -1.3, "y": -0.8, "alto": 0.7},
          {"pieza": "lata", "x": -0.5, "y": -0.25},
          {"pieza": "lata", "x": 0.55, "y": -0.3, "color": "#c03028", "letrero": "TROPI"},
          {"pieza": "carrusel_discos", "x": 0, "y": -0.75, "z0": 0.92}
        ],
        "luces": [{"tipo": "foco", "x": 0.3, "y": 1.5, "z": 2.6, "hacia": [0, -0.8, 0.5], "angulo": 58, "color": "#ffc890", "fuerza": 1.7, "radio": 7}]
      }
    },
    "escenas": [
      {
        "dur": 7,
        "mundo": "rincon",
        "camara": {"ojo": [0, 1.7, 1.35], "mira": [0, -1.2, 0.92], "lente": 2.8, "a": {"ojo": [0, 1.45, 1.3], "mira": [0, -1.2, 0.92]}},
        "textos": [{"estilo": "flechas", "pos": [540, 1000]}, {"estilo": "pulsa", "texto": "{o} VOLVER   {x} ESCUCHAR", "pos": [540, 1480]}],
        "sonidos": [{"tipo": "cursor", "en": 1.2}, {"tipo": "cursor", "en": 2.7}, {"tipo": "cursor", "en": 4.2}, {"tipo": "cursor", "en": 5.7}]
      }
    ]
  },
  {
    "titulo": "Parada nueve",
    "formato": "9:16",
    "consola": {"resolucion": 270, "tele": 0.25},
    "acabado": {"base": "nostalgia", "saturacion": 0.85, "brillo": 1.3},
    "letra": "maquina",
    "musica": {"tema": "noche", "vol": 0.4},
    "reparto": {
      "lia": {"nombre": "Lía", "estilo": "realista", "silueta": "curva", "pelo": "largo", "colorPelo": "#e6cf86", "piel": "#efc7a6", "ojos": "#5a7a9c", "ropa": "chaqueta", "color": "#6c7c60", "pantalon": "#3a3448", "botas": "#2c2430"}
    },
    "mundos": {
      "esquina": {
        "suelo": "asfalto_roto", "color": "#4c4a54", "hora": "atardecer",
        "calles": [{"eje": "x", "en": 5.6, "ancho": 6, "acera": 2.2}],
        "piezas": [
          {"pieza": "minimercado", "x": 4.6, "y": -2.6, "w": 7, "d": 5, "h": 3.6, "letrero": "SIEMPRE ABIERTO"},
          {"pieza": "paradero", "x": -2.4, "y": 1.1, "letrero": "PARADA 9|NOCTURNO"},
          {"pieza": "poste_luz", "x": 0.5, "y": 2.3, "giro": 180},
          {"pieza": "cables", "x": 0, "y": 2.4, "w": 30, "h": 6},
          {"pieza": "marcador", "x": -0.5, "y": 1.7, "diseno": "orbe", "alto": 1.05, "color": "#46f08c"},
          {"pieza": "bloque_pisos", "x": -15, "y": -20, "h": 14},
          {"pieza": "arbol_frondoso", "x": 8, "y": -14, "alto": 6, "color": "#5c6a50"}
        ]
      },
      "bus": {
        "suelo": "nada", "hora": "noche",
        "piezas": [{"pieza": "interior_bus", "x": 0, "y": 0, "letrero": "PARADA 9"}]
      }
    },
    "escenas": [
      {
        "dur": 4.5, "mundo": "esquina",
        "camara": {"ojo": [3, 11.5, 2.4], "mira": [0.2, 0.6, 1.5], "lente": 2.6, "a": {"ojo": [2.2, 9.8, 2.2], "mira": [0, 0.8, 1.4]}},
        "textos": [{"estilo": "lugar", "texto": "Parada 9", "sub": "Ruta nocturna, 9:47 p. m.", "desde": 0.6, "hasta": 3.8}, {"estilo": "saltar", "texto": "PULSA {x} PARA SALTAR"}],
        "sonidos": [{"tipo": "ciudad", "en": 0}]
      },
      {
        "dur": 3, "mundo": "esquina", "corte": "fundido",
        "camara": {"ojo": [0.4, 3.6, 1.3], "mira": [-0.5, 1.7, 1.15], "lente": 2.4, "a": {"ojo": [0, 3, 1.22], "mira": [-0.5, 1.7, 1.12]}},
        "efectos": [{"tipo": "brillo", "en": [-0.5, 1.7, 1.15], "desde": 0.9}],
        "textos": [{"estilo": "saltar", "texto": "PULSA {x} PARA SALTAR"}]
      },
      {
        "dur": 4, "mundo": "bus", "corte": "fundido",
        "actores": [{"id": "lia", "x": 1.12, "y": 0.98, "giro": 0, "accion": "sienta_apoya", "asiento": 0.51}],
        "camara": {"ojo": [4.3, -0.5, 1.7], "mira": [-1, 0.75, 1.0], "lente": 2.4},
        "textos": [{"estilo": "saltar", "texto": "PULSA {x} PARA SALTAR"}],
        "sonidos": [{"tipo": "motor", "en": 0}]
      },
      {
        "dur": 4.5, "mundo": "bus", "corte": "seco",
        "actores": [{"id": "lia", "x": 1.12, "y": 0.98, "giro": 0, "accion": "sienta_apoya", "asiento": 0.51, "cara": "triste"}],
        "camara": {"ojo": [2.3, -0.1, 1.32], "mira": [1.15, 0.92, 1.12], "lente": 2.8, "a": {"ojo": [2.15, 0, 1.3], "mira": [1.15, 0.92, 1.12]}},
        "textos": [{"estilo": "saltar", "texto": "PULSA {x} PARA SALTAR"}]
      }
    ]
  },
  {
    "titulo": "Domingo de vinilos",
    "formato": "9:16",
    "acabado": {"base": "nostalgia", "brillo": 1.2},
    "musica": {"tema": "noche", "vol": 0.5},
    "mundos": {
      "sala": {
        "suelo": "nada", "hora": "interior",
        "piezas": [
          {"pieza": "cuarto", "w": 4.6, "d": 4.2, "h": 2.6, "textura": "panel_madera", "color": "#b07a48", "suelo": "moqueta", "acento": "#6a4a30"},
          {"pieza": "ventana_noche", "x": 1.25, "y": -2.06, "w": 1.1, "h": 1.2, "z0": 1.05, "diseno": "noche", "color": "#7a5a3c"},
          {"pieza": "tapete", "x": 0, "y": 0.2, "w": 2.4, "d": 1.7, "diseno": "estrella", "color": "#b02818"},
          {"pieza": "estante_discos", "id": "e", "x": -1.0, "y": -1.88},
          {"pieza": "tocadiscos", "sobre": "e", "x": -0.22, "y": 0, "color2": "#f080b0"},
          {"pieza": "equipo_sonido", "sobre": "e", "x": 0.3, "y": 0},
          {"pieza": "parlante", "x": -1.95, "y": -1.78, "w": 0.42, "d": 0.36, "h": 0.95},
          {"pieza": "parlante", "x": 0.02, "y": -1.78, "w": 0.42, "d": 0.36, "h": 0.95},
          {"pieza": "lampara_lava", "x": 1.95, "y": -1.82},
          {"pieza": "lata", "x": 0.6, "y": 0.55, "color": "#d82828"}
        ],
        "luces": [{"tipo": "foco", "x": 0.6, "y": 1.6, "z": 2.4, "hacia": [-1, -3.5, 1], "angulo": 55, "color": "#ffc890", "fuerza": 2.2, "radio": 9}]
      }
    },
    "escenas": [
      {
        "dur": 4, "mundo": "sala",
        "actores": [{"id": "mostaza", "pieza": "gato", "x": -0.35, "y": 0.15, "giro": -114, "pelaje": "atigrado", "color": "#e0883a", "accion": "sienta"}],
        "camara": {"ojo": [0.3, 1.4, 0.85], "mira": [-0.75, -1.2, 0.6], "lente": 2.2, "a": {"ojo": [0.2, 1.25, 0.82], "mira": [-0.75, -1.2, 0.6]}},
        "efectos": [{"tipo": "notas", "en": [-1.2, -1.85, 1.15], "desde": 0.4}],
        "textos": [{"estilo": "redes", "texto": "Mostaza elige el disco del domingo", "desde": 0.5, "hasta": 3.8}]
      },
      {
        "dur": 3, "mundo": "sala", "corte": "disuelve",
        "camara": {"ojo": [-1.05, -1.2, 1.5], "mira": [-1.2, -1.95, 1.05], "lente": 2, "a": {"ojo": [-1.1, -1.35, 1.42], "mira": [-1.2, -1.95, 1.05]}},
        "efectos": [{"tipo": "notas", "en": [-1.2, -1.85, 1.15], "desde": 0}]
      },
      {
        "dur": 3, "mundo": "sala", "corte": "disuelve",
        "actores": [{"id": "mostaza", "pieza": "gato", "x": -0.35, "y": 0.15, "giro": 70, "pelaje": "atigrado", "color": "#e0883a", "accion": "sienta"}],
        "camara": {"ojo": [-0.1, 0.95, 0.42], "mira": [-0.3, 0.15, 0.3], "lente": 2.4}
      },
      {
        "dur": 3, "mundo": "sala", "corte": "disuelve",
        "camara": {"ojo": [1.1, -0.5, 1.2], "mira": [1.85, -2, 1.0], "lente": 2.2}
      },
      {
        "dur": 3.5, "mundo": "sala", "corte": "disuelve",
        "actores": [{"id": "mostaza", "pieza": "gato", "x": 0.1, "y": 0.2, "giro": 150, "pelaje": "atigrado", "color": "#e0883a", "accion": "duerme"}],
        "camara": {"ojo": [1.3, 1.6, 1.3], "mira": [-0.2, -0.5, 0.35], "lente": 2.2},
        "efectos": [{"tipo": "notas", "en": [-1.2, -1.85, 1.15], "desde": 0}],
        "textos": [{"estilo": "redes", "texto": "Lado B: siesta", "desde": 0.5, "pos": [540, 1640]}]
      }
    ]
  },
  {
    "titulo": "Cara de lunes",
    "formato": "9:16",
    "musica": {"tema": "pueblo", "vol": 0.45},
    "reparto": {
      "rogelio": {"nombre": "Rogelio", "estilo": "realista", "pelo": "raya", "colorPelo": "#3a2a20", "bigote": true, "piel": "#dcae8c", "ojos": "#4a3a2c", "ropa": "camisa", "color": "#dfe6ee", "pantalon": "#3a3c44", "botas": "#2a2420", "complexion": "gorda"}
    },
    "mundos": {
      "loma": {
        "suelo": "pasto", "hora": "dia", "cielo": ["#efe2c0", "#fff6e2"], "niebla": 45,
        "piezas": [
          {"pieza": "prado", "x": 0, "y": 0, "w": 12, "d": 12, "color": "#f8f6ee"},
          {"pieza": "arbol_frondoso", "x": -7, "y": -12, "alto": 6, "semilla": 2},
          {"pieza": "arbol_frondoso", "x": 6, "y": -15, "alto": 7, "semilla": 5}
        ]
      }
    },
    "escenas": [
      {
        "dur": 3.2, "mundo": "loma",
        "actores": [{"id": "rogelio", "x": 0, "y": 0, "giro": 90, "accion": "quieto", "cara": "triste"}],
        "camara": {"ojo": [0, 3.1, 1.3], "mira": [0, 0, 1.15], "lente": 2.4, "a": {"ojo": [0, 2.5, 1.4], "mira": [0, 0, 1.15]}},
        "textos": [{"estilo": "redes", "texto": "Yo el lunes a las 7:00", "desde": 0.2}]
      },
      {
        "dur": 3, "mundo": "loma", "corte": "seco",
        "actores": [{"id": "rogelio", "x": 0, "y": 0, "giro": 90, "accion": "habla", "cara": "triste"}],
        "camara": {"ojo": [0.1, 0.7, 1.64], "mira": [0, 0, 1.6], "lente": 2.4},
        "textos": [{"estilo": "redes", "texto": "fingiendo que dormí bien", "desde": 0.2}]
      },
      {
        "dur": 3.6, "mundo": "loma", "corte": "blanco",
        "actores": [{"id": "rogelio", "x": 0, "y": 0, "giro": 90, "accion": "baila", "cara": "feliz"}],
        "camara": {"ojo": [0.4, 3.4, 1.2], "mira": [0, 0, 1.0], "lente": 2.4},
        "textos": [{"estilo": "redes", "texto": "Yo el viernes a las 5:00", "desde": 0.2}]
      }
    ]
  },
  {
    "titulo": "No hay cambio",
    "formato": "9:16",
    "acabado": {"base": "tienda", "brillo": 1.25},
    "musica": "nada",
    "reparto": {
      "felix": {"nombre": "Don Félix", "estilo": "realista", "edad": "mayor", "pelo": "coronilla", "colorPelo": "#e0dcd4", "bigote": true, "piel": "#d0a080", "ojos": "#4a3a2c", "ropa": "uniforme", "color": "#c8282c", "pantalon": "#2a2c34", "insignia": "#e8c030"}
    },
    "mundos": {
      "tienda": {
        "suelo": "nada", "hora": "noche",
        "piezas": [
          {"pieza": "cuarto", "w": 5, "d": 4.4, "h": 2.8, "textura": "yeso", "color": "#e8e4d8", "suelo": "baldosa", "acento": "#c8c4b8"},
          {"pieza": "estante_tienda", "x": 0, "y": -2.0},
          {"pieza": "mostrador", "x": 0, "y": 0.35},
          {"pieza": "tubo_luz", "x": 0, "y": -0.6, "z0": 2.8}
        ]
      }
    },
    "escenas": [
      {
        "dur": 3.4, "mundo": "tienda",
        "actores": [{"id": "felix", "x": 0, "y": -0.65, "giro": 90, "accion": "quieto"}],
        "camara": {"ojo": [0.3, 3.4, 1.55], "mira": [0, -0.6, 1.25], "lente": 2.4, "a": {"ojo": [0.2, 3, 1.55]}},
        "textos": [{"estilo": "redes", "texto": "—Buenas, ¿me cobra esto?", "desde": 0.3}],
        "sonidos": [{"tipo": "cursor", "en": 0.4}]
      },
      {
        "dur": 3, "mundo": "tienda", "corte": "seco",
        "actores": [{"id": "felix", "x": 0, "y": -0.65, "giro": 90, "accion": "habla"}],
        "camara": {"ojo": [0.08, 0.55, 1.66], "mira": [0, -0.65, 1.6], "lente": 2.4},
        "textos": [{"estilo": "redes", "texto": "No hay cambio.", "desde": 0.2}]
      },
      {
        "dur": 3, "mundo": "tienda", "corte": "seco",
        "actores": [{"id": "felix", "x": 0, "y": -0.65, "giro": 90, "accion": "habla", "cara": "picaro"}],
        "camara": {"ojo": [0.45, 0.75, 1.62], "mira": [0, -0.65, 1.58], "lente": 2.4},
        "textos": [{"estilo": "redes", "texto": "Pero hay chicles.", "desde": 0.2}]
      }
    ]
  },
  {
    "titulo": "Cinco minutos más",
    "formato": "9:16",
    "musica": {"tema": "aventura", "vol": 0.35},
    "reparto": {
      "orlando": {"nombre": "Sir Orlando", "estilo": "realista", "ropa": "armadura", "color": "#b8c0cc", "sombrero": "yelmo", "pantalon": "#9aa2ae", "botas": "#5c6470"}
    },
    "mundos": {
      "prado": {
        "suelo": "pasto", "hora": "tarde",
        "piezas": [
          {"pieza": "prado", "x": 0, "y": 0, "w": 14, "d": 14},
          {"pieza": "pasto_alto", "x": 1.1, "y": 0.9},
          {"pieza": "pasto_alto", "x": -1.3, "y": -0.8},
          {"pieza": "pasto_alto", "x": 0.6, "y": -1.2},
          {"pieza": "escudo", "x": 0.95, "y": -0.45, "giro": 30}
        ]
      }
    },
    "escenas": [
      {
        "dur": 5, "mundo": "prado",
        "actores": [{"id": "orlando", "x": 0, "y": 0, "giro": 90, "accion": "tumbado"}],
        "camara": {"ojo": [0.15, 0.02, 2.6], "mira": [0, 0, 0], "lente": 2.4, "a": {"ojo": [0.2, 0.03, 4.4]}},
        "textos": [{"estilo": "redes", "texto": "La misión empezaba a las 8:00", "desde": 0.4}]
      },
      {
        "dur": 3.5, "mundo": "prado", "corte": "seco",
        "actores": [{"id": "orlando", "x": 0, "y": 0, "giro": 90, "accion": "tumbado", "cara": "dormido"}],
        "camara": {"ojo": [0.12, -0.72, 1.15], "mira": [-0.05, -0.72, 0], "lente": 2.4},
        "textos": [{"estilo": "redes", "texto": "Son las 11:40", "desde": 0.3}]
      }
    ]
  },
  {
    "titulo": "Calle de los Pinos",
    "formato": "9:16",
    "acabado": {"base": "nostalgia", "saturacion": 0.9},
    "musica": {"tema": "noche", "vol": 0.4},
    "mundos": {
      "barrio": {
        "suelo": "nieve", "hora": "noche", "cielo": {"estrellas": 1, "luna": true},
        "calles": [{"eje": "x", "en": 5, "ancho": 6, "acera": 1.6}],
        "piezas": [
          {"pieza": "casa", "x": -8, "y": -3, "color": "#c8b898", "navidad": true, "titila": true, "nieve": true},
          {"pieza": "casa", "x": 0, "y": -3.5, "color": "#a8bcc8", "navidad": true, "titila": true, "nieve": true},
          {"pieza": "casa", "x": 8, "y": -3, "color": "#d8c0a8", "navidad": true, "nieve": true},
          {"pieza": "abeto", "x": -4, "y": -5, "nieve": true},
          {"pieza": "abeto", "x": 4.3, "y": -5.5, "nieve": true},
          {"pieza": "abeto", "x": 12, "y": -4, "nieve": true},
          {"pieza": "auto", "x": 3.8, "y": 0.2, "giro": 90, "color": "#b8282c", "nieve": true},
          {"pieza": "muneco_nieve", "x": -2.4, "y": 0.8, "giro": 30},
          {"pieza": "pala_nieve", "x": -1.6, "y": 1.2},
          {"pieza": "papa_noel", "x": 1.4, "y": 0.3},
          {"pieza": "reno_luz", "x": -6, "y": 0.6, "giro": 60},
          {"pieza": "reno_luz", "x": -4.8, "y": 0, "giro": 20, "diseno": "come"},
          {"pieza": "senal_rombo", "x": 6.4, "y": 2.4, "giro": 180, "letrero": "CRUCE|DE RENOS"},
          {"pieza": "poste_luz", "x": -3, "y": 2.4, "giro": 180},
          {"pieza": "poste_luz", "x": 9, "y": 2.4, "giro": 180}
        ]
      }
    },
    "escenas": [
      {
        "dur": 4.5, "mundo": "barrio", "clima": "nieve",
        "camara": {"ojo": [1.5, 17, 5], "mira": [0, -2, 1.8], "lente": 2.2, "a": {"ojo": [0.8, 15, 4.6], "mira": [0, -2, 1.8]}},
        "textos": [{"estilo": "lugar", "texto": "Calle de los Pinos", "sub": "24 de diciembre, 11:52 p. m.", "desde": 0.6, "hasta": 4}]
      },
      {
        "dur": 3.5, "mundo": "barrio", "clima": "nieve", "corte": "disuelve",
        "actores": [{"pieza": "ciervo", "x": 8.2, "y": 1.3, "giro": 200, "accion": "come"}, {"pieza": "ciervo", "x": 9.7, "y": 1, "giro": 150, "accion": "quieto"}],
        "camara": {"ojo": [5.4, 8.6, 1.5], "mira": [7.9, 1.2, 1.0], "lente": 2.4}
      },
      {
        "dur": 3.5, "mundo": "barrio", "clima": "nieve", "corte": "disuelve",
        "actores": [{"pieza": "trineo", "ruta": [[-26, -14, 11], [26, -14, 11]], "vel": 12}],
        "camara": {"ojo": [0, 9, 2], "mira": [0, -6, 9], "lente": 2.2}
      },
      {
        "dur": 4, "mundo": "barrio", "clima": "nieve", "corte": "disuelve",
        "camara": {"ojo": [-0.6, 4.6, 1.5], "mira": [-0.8, -2, 1.4], "lente": 2.4, "a": {"ojo": [-0.6, 4, 1.5], "mira": [-0.8, -2, 1.4]}},
        "textos": [{"estilo": "redes", "texto": "Alguien pasó volando. Nadie lo vio.", "desde": 0.6}]
      }
    ]
  },
  {
    "titulo": "El organillero",
    "formato": "9:16",
    "acabado": {"base": "nostalgia", "saturacion": 0.95},
    "musica": {"tema": "pueblo", "vol": 0.5},
    "reparto": {
      "tito": {"nombre": "Don Tito", "estilo": "realista", "edad": "mayor", "pelo": "coronilla", "colorPelo": "#e8e4dc", "bigote": true, "piel": "#d4a482", "ojos": "#4a3a2c", "ropa": "uniforme", "color": "#e2d6b8", "pantalon": "#6a4a32", "botas": "#1a1a1a", "insignia": ["#f0c020", "#2a52b8", "#c83c32"]},
      "luis": {"nombre": "Luis", "estilo": "realista", "pelo": "atras", "colorPelo": "#4a3424", "piel": "#e0b898", "ojos": "#4a3a2c", "ropa": "cuero", "color": "#4c3022", "color2": "#8a8c90", "pantalon": "#3c4a64"}
    },
    "mundos": {
      "plaza": {
        "suelo": "concreto", "hora": "dia", "cielo": ["#f2d9a8", "#fff4dc"], "niebla": 40,
        "piezas": [
          {"pieza": "casa", "x": -7, "y": -7, "color": "#d8b890"},
          {"pieza": "casa", "x": 1.5, "y": -7.5, "color": "#b8c8b0"},
          {"pieza": "casa", "x": 10, "y": -7, "color": "#e0c8a8"},
          {"pieza": "arbol_frondoso", "x": -3.4, "y": -2.6, "alto": 5, "semilla": 3},
          {"pieza": "poste_luz", "x": 3.2, "y": -1.6},
          {"pieza": "organillo", "x": -0.62, "y": 0.02}
        ]
      }
    },
    "escenas": [
      {
        "dur": 4, "mundo": "plaza",
        "actores": [{"id": "tito", "x": 0, "y": 0, "giro": 90, "accion": "manivela"}],
        "camara": {"ojo": [0.8, 6.4, 2.0], "mira": [-0.2, 0, 1.1], "lente": 2.4, "a": {"ojo": [0.5, 4.8, 1.8], "mira": [-0.2, 0, 1.15]}},
        "textos": [{"estilo": "lugar", "texto": "Plaza del Reloj", "sub": "domingo, 4:10 p. m.", "desde": 0.5, "hasta": 3.6}]
      },
      {
        "dur": 3.5, "mundo": "plaza", "corte": "seco",
        "actores": [{"id": "tito", "x": 0, "y": 0, "giro": 90, "accion": "manivela"}],
        "camara": {"ojo": [0.45, 0.95, 1.68], "mira": [0, 0, 1.62], "lente": 2.4},
        "textos": [{"estilo": "redes", "texto": "40 años tocando la misma canción", "desde": 0.2}]
      },
      {
        "dur": 4, "mundo": "plaza", "corte": "seco",
        "actores": [{"id": "tito", "x": 0, "y": 0, "giro": 90, "accion": "manivela"}, {"id": "luis", "ruta": [[3.2, 1.3], [1.3, 0.9]], "vel": 1.2}],
        "camara": {"ojo": [0.9, 4.6, 1.55], "mira": [0.5, 0.3, 1.15], "lente": 2.4},
        "textos": [{"estilo": "redes", "texto": "Hoy alguien por fin le pidió otra", "desde": 0.3}],
        "sonidos": [{"tipo": "moneda", "en": 3.2}]
      },
      {
        "dur": 3, "mundo": "plaza", "corte": "seco",
        "actores": [{"id": "tito", "x": 0, "y": 0, "giro": 90, "accion": "habla", "cara": "feliz"}],
        "camara": {"ojo": [0.45, 0.95, 1.68], "mira": [0, 0, 1.62], "lente": 2.4},
        "textos": [{"estilo": "redes", "texto": "No se sabe otra.", "desde": 0.2}]
      }
    ]
  },
  {
    "titulo": "La hora dorada",
    "formato": "9:16",
    "consola": "ps2",
    "musica": {
      "tema": "pueblo",
      "vol": 0.45
    },
    "reparto": {
      "ramon": {
        "nombre": "Don Ramón",
        "edad": "mayor",
        "pelo": "coronilla",
        "colorPelo": "#dcd6cc",
        "bigote": true,
        "piel": "#c99a78",
        "ojos": "#4a3a2c",
        "ropa": "chaleco",
        "color": "#e8e2d4",
        "color2": "#5a4a3a",
        "pantalon": "#3a3630",
        "botas": "#1c1410"
      },
      "ana": {
        "nombre": "Ana",
        "silueta": "curva",
        "pelo": "largo",
        "colorPelo": "#2e1c14",
        "piel": "#d8a67e",
        "ojos": "#3a2a20",
        "ropa": "chaqueta",
        "color": "#8a3a30",
        "color2": "#ece6da",
        "pantalon": "#2c3448",
        "botas": "#2a1e18"
      }
    },
    "mundos": {
      "plaza": {
        "suelo": "concreto",
        "hora": "tarde",
        "niebla": 45,
        "piezas": [
          {
            "pieza": "casa",
            "x": -7,
            "y": -7,
            "color": "#d8b890"
          },
          {
            "pieza": "casa",
            "x": 1.5,
            "y": -7.5,
            "color": "#c8b4a0"
          },
          {
            "pieza": "casa",
            "x": 10,
            "y": -7,
            "color": "#e0c8a8"
          },
          {
            "pieza": "arbol_frondoso",
            "x": -3.6,
            "y": -2.4,
            "alto": 5.2,
            "semilla": 3
          },
          {
            "pieza": "arbol_frondoso",
            "x": 5.2,
            "y": -3.2,
            "alto": 4.6,
            "semilla": 8
          },
          {
            "pieza": "farola",
            "x": -1.5,
            "y": -0.5
          },
          {
            "pieza": "banco",
            "x": -2.2,
            "y": -0.6
          },
          {
            "pieza": "buzon",
            "x": 2.6,
            "y": -1.2
          }
        ]
      }
    },
    "escenas": [
      {
        "dur": 3.6,
        "mundo": "plaza",
        "actores": [
          {
            "id": "ramon",
            "x": 0,
            "y": 0,
            "giro": 90,
            "accion": "espera"
          }
        ],
        "camara": {
          "ojo": [
            1.2,
            8.5,
            2.6
          ],
          "mira": [
            0,
            0,
            1.3
          ],
          "lente": 2.4,
          "a": {
            "ojo": [
              0.8,
              6,
              2.1
            ],
            "mira": [
              0,
              0,
              1.3
            ]
          }
        },
        "textos": [
          {
            "estilo": "lugar",
            "texto": "Plaza Mayor",
            "sub": "6:02 p. m.",
            "desde": 0.3,
            "hasta": 3.3
          }
        ],
        "clima": "hojas"
      },
      {
        "dur": 3,
        "mundo": "plaza",
        "corte": "seco",
        "actores": [
          {
            "id": "ramon",
            "x": 0,
            "y": 0,
            "giro": 90,
            "accion": "espera"
          }
        ],
        "camara": {
          "ojo": [
            0.55,
            1.25,
            1.64
          ],
          "mira": [
            0,
            0,
            1.58
          ],
          "lente": 2.4,
          "a": {
            "ojo": [
              0.42,
              0.9,
              1.65
            ],
            "mira": [
              0,
              0,
              1.6
            ]
          }
        },
        "textos": [
          {
            "estilo": "redes",
            "texto": "Don Ramón espera aquí cada tarde",
            "desde": 0.2
          }
        ],
        "clima": "hojas"
      },
      {
        "dur": 3.6,
        "mundo": "plaza",
        "corte": "seco",
        "actores": [
          {
            "id": "ramon",
            "x": 0,
            "y": 0,
            "giro": 90,
            "accion": "espera"
          },
          {
            "id": "ana",
            "ruta": [
              [
                4,
                1.6
              ],
              [
                0.95,
                0.55
              ]
            ],
            "vel": 1.25,
            "mira": "ramon"
          }
        ],
        "camara": {
          "ojo": [
            0.6,
            4.8,
            1.6
          ],
          "mira": [
            0.6,
            0.2,
            1.2
          ],
          "lente": 2.4
        },
        "textos": [
          {
            "estilo": "redes",
            "texto": "Hoy alguien se acercó",
            "desde": 0.3
          }
        ],
        "clima": "hojas"
      },
      {
        "dur": 2.6,
        "mundo": "plaza",
        "corte": "seco",
        "actores": [
          {
            "id": "ramon",
            "x": 0,
            "y": 0,
            "giro": 90,
            "accion": "espera",
            "mira": "ana"
          },
          {
            "id": "ana",
            "x": 0.95,
            "y": 0.55,
            "accion": "habla",
            "cara": "feliz",
            "mira": "ramon"
          }
        ],
        "camara": {
          "ojo": [
            0.15,
            0.72,
            1.6
          ],
          "mira": [
            0.95,
            0.55,
            1.54
          ],
          "lente": 2.4
        },
        "textos": [
          {
            "estilo": "redes",
            "texto": "¿A quién espera?",
            "desde": 0.2
          }
        ],
        "clima": "hojas"
      },
      {
        "dur": 3,
        "mundo": "plaza",
        "corte": "seco",
        "actores": [
          {
            "id": "ramon",
            "x": 0,
            "y": 0,
            "giro": 90,
            "accion": "rie",
            "cara": "feliz",
            "mira": "ana"
          },
          {
            "id": "ana",
            "x": 0.95,
            "y": 0.55,
            "accion": "quieto",
            "mira": "ramon"
          }
        ],
        "camara": {
          "ojo": [
            0.75,
            1.15,
            1.64
          ],
          "mira": [
            0,
            0,
            1.6
          ],
          "lente": 2.4
        },
        "textos": [
          {
            "estilo": "redes",
            "texto": "A que se ponga el sol.",
            "desde": 0.2
          }
        ],
        "clima": "hojas"
      },
      {
        "dur": 3.8,
        "mundo": "plaza",
        "corte": "seco",
        "actores": [
          {
            "id": "ramon",
            "x": 0,
            "y": 0,
            "giro": 90,
            "accion": "quieto"
          },
          {
            "id": "ana",
            "x": 0.85,
            "y": 0.1,
            "giro": 90,
            "accion": "quieto"
          }
        ],
        "camara": {
          "ojo": [
            0.4,
            5,
            1.6
          ],
          "mira": [
            0.4,
            0,
            1.3
          ],
          "lente": 2.4,
          "a": {
            "ojo": [
              0.4,
              7.5,
              3.4
            ],
            "mira": [
              0.4,
              0,
              1.6
            ]
          }
        },
        "textos": [
          {
            "estilo": "redes",
            "texto": "Hay citas que nunca fallan.",
            "desde": 0.4
          }
        ],
        "clima": "hojas"
      }
    ]
  }
];
