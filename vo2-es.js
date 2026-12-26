/* vo2-es.js — traduce al español los textos de interfaz de las páginas viejas
   (Entreno, Salud, Hábitos, Tendencias) SIN tocar su lógica: solo cambia lo que se ve.
   Coincidencia exacta por texto completo; lo que no está aquí se queda como estaba. */
(function () {
  'use strict';
  if (window.__vo2Es) return; window.__vo2Es = true;
  var D = {
    /* ---- Hábitos (nombres y etiquetas) ---- */
    '+80% sleep': '+80 % de sueño', 'whoop sleep % >= 80': 'Sueño WHOOP ≥ 80 %', 'brush teeth': 'Cepillarme los dientes',
    '+3l water': '+3 L de agua', '5k steps': '5 mil pasos', 'walks': 'Caminatas', 'stretching': 'Estiramientos',
    'meditate': 'Meditar', 'walk the dog': 'Pasear al perro', 'no phone 30 min': 'Sin celular 30 min',
    'streak': 'Racha', 'best streak': 'Mejor racha', 'build': 'Construir', 'quit': 'Dejar', 'split': 'Rotación',
    'pull-ups · starting point': 'Dominadas · punto de partida',
    /* ---- Agua / dolor ---- */
    'water coach': 'Control de agua', 'water': 'Agua', 'yesterday': 'Ayer', 'healthy zone': 'zona saludable',
    'start the day — first one in.': 'Empieza el día: la primera ya.', 'why this target?': '¿Por qué esta meta?',
    'last 14 days': 'Últimos 14 días', 'nothing logged this day.': 'Nada registrado este día.',
    'behind pace — drink one in the next hour.': 'Vas atrasado: toma una en la próxima hora.',
    'strong — way past target.': 'Muy bien: superaste la meta.', 'daily target': 'Meta diaria',
    '+ sex / age adjustment': '+ Ajuste por sexo / edad', 'weight': 'Peso', 'weight unit': 'Unidad de peso', 'age': 'Edad',
    'sex': 'Sexo', 'male': 'Hombre', 'female': 'Mujer', 'other': 'Otro', 'profile': 'Perfil', 'display': 'Pantalla',
    'show water as': 'Mostrar agua como', 'bottles': 'Botellas', 'glasses': 'Vasos', 'bottle size (ml)': 'Tamaño de botella (ml)',
    'glass size (ml)': 'Tamaño de vaso (ml)', 'caffeine': 'Cafeína', 'average caffeine per day (mg)': 'Cafeína promedio al día (mg)',
    'reset all': 'Borrar todo', 'export json': 'Exportar JSON', 'settings': 'Ajustes',
    'any pain/discomfort today?': '¿Algún dolor o molestia hoy?', 'purely informational — never affects your score': 'Solo informativo: nunca afecta tu puntuación',
    'no': 'No', 'log pain': 'Registrar dolor', 'drank a bottle': 'Tomé una botella', 'drank a glass': 'Tomé un vaso',
    /* ---- Entreno ---- */
    'high recovery': 'Recuperación alta', 'rhr': 'FC reposo',
    '+ add': '+ Añadir', '+ add day': '+ Añadir día', '+ add gym': '+ Añadir gimnasio', '+ add habit': '+ Añadir hábito',
    '+ add nutrient / mineral': '+ Añadir nutriente / mineral',
    'activities': 'Actividades', 'activity type': 'Tipo de actividad', 'add': 'Añadir', 'add exercise': 'Añadir ejercicio',
    'add selected': 'Añadir selección', 'back': 'Atrás', '← back': '← Atrás', 'best set': 'Mejor set', 'bike': 'Bici',
    'bodyweight (track reps only, no weight)': 'Bodyweight (solo reps, sin peso)',
    'bodyweight — log reps only': 'Bodyweight: registra solo reps',
    'cancel': 'Cancelar', 'capture': 'Capturar', 'close': 'Cerrar', 'compare': 'Comparar',
    'compare to a different photo': 'Comparar con otra foto', 'composition estimate': 'Estimación de composición',
    'count': 'Cantidad', 'daily': 'Diario', 'data': 'Datos', 'date': 'Fecha', 'day': 'Día', 'days': 'Días',
    'days cycle in this order, repeating forever. today is whichever entry is highlighted. use': 'Los días se repiten en este orden. Hoy es el que está resaltado. Usa',
    'delete': 'Eliminar', 'delete this exercise': 'Eliminar este ejercicio', 'delete this routine': 'Eliminar esta rutina',
    'distance (km)': 'Distancia (km)', 'done': 'Listo', '✓ done': '✓ Listo', 'duration (min)': 'Duración (min)',
    'edit': 'Editar', 'edit / delete': 'Editar / eliminar', 'edit split rotation': 'Editar rotación del split',
    'enter weight': 'Ingresa el peso', 'enter weight (kg)': 'Ingresa el peso (kg)', 'est. 1rm': '1RM estimado', 'exercise': 'Ejercicio', 'exercises': 'Ejercicios',
    'export json': 'Exportar JSON', 'flip camera': 'Voltear cámara', 'from library': 'De la biblioteca', 'generate / regenerate': 'Generar / regenerar', 'generate objectives': 'Generar objetivos',
    'gym': 'Gimnasio', 'gyms': 'Gimnasios', 'history': 'Historial', 'import json': 'Importar JSON',
    'import whoop workouts': 'Importar entrenos de WHOOP', 'import garmin workouts': 'Importar entrenos de Garmin',
    'import from garmin': 'Importar de Garmin', 'import from whoop': 'Importar de WHOOP',
    'import last 7 days': 'Importar últimos 7 días', 'increment': 'Incremento', 'kind (optional)': 'Tipo (opcional)',
    'logged today': 'Registrado hoy', 'last time': 'La última vez', 'link to day(s)': 'Vincular a día(s)',
    'log a set': 'Registrar un set', 'log an activity': 'Registrar una actividad', 'log set': 'Registrar set',
    'log this set': 'Registrar este set', 'log your first weight to start tracking.': 'Registra tu primer peso para empezar el seguimiento.',
    'mark workout done': 'Marcar entreno como hecho', 'name': 'Nombre', 'need 2+ sessions for trend': 'Se necesitan 2+ sesiones para ver la tendencia',
    'new routine': 'Nueva rutina', 'next day': 'Día siguiente', 'next session': 'Próxima sesión',
    'no exercises here yet. tap': 'Aún no hay ejercicios aquí. Toca', 'no logs yet.': 'Aún no hay registros.',
    'no objectives generated yet this week — tap the refresh icon to have claude build a strength + triathlon training plan from your recent history.': 'Todavía no hay objetivos esta semana: toca el icono de actualizar para generar un plan de fuerza y triatlón a partir de tu historial reciente.',
    'no photos yet · tap take photo to start': 'Aún no hay fotos · toca Tomar foto para empezar',
    'no routines yet. tap': 'Aún no hay rutinas. Toca',
    "no sets logged today — log one above and it'll appear here.": 'Hoy no hay sets registrados: registra uno arriba y aparecerá aquí.',
    'notes': 'Notas', 'nothing logged this day': 'Nada registrado este día', 'open progress photos': 'Abrir fotos de progreso',
    'optional — how it felt, route, weather, etc.': 'Opcional: cómo te sentiste, ruta, clima, etc.',
    'outdated — tap refresh to update.': 'Desactualizado: toca actualizar.', 'progress photos': 'Fotos de progreso',
    'pace': 'Ritmo', 'past workouts': 'Entrenos pasados', 'perceived effort (1–5)': 'Esfuerzo percibido (1–5)',
    'previous day': 'Día anterior', 'progress': 'Progreso', 'progressive overload coach': 'Entreno', 're-plan rest of week': 'Replanear el resto de la semana',
    'refresh': 'Actualizar', 'refresh recommendation': 'Actualizar recomendación', 'reps': 'Reps',
    'reps max': 'Reps máx', 'reps min': 'Reps mín', 'reset all': 'Restablecer todo',
    'rest of week (rebalanced)': 'Resto de la semana (reajustado)', 'routine': 'Rutina', 'routines': 'Rutinas',
    'run': 'Correr', 'save': 'Guardar', 'save activity': 'Guardar actividad', 'save routine': 'Guardar rutina',
    'sessions': 'Sesiones', 'settings': 'Ajustes', 'split': 'Split', 'start': 'Empezar',
    'starting weight': 'Peso inicial', 'stats': 'Estadísticas', 'strength': 'Fuerza', 'strength split': 'Split de fuerza',
    'swim': 'Nadar', 'today': 'Hoy', 'take photo': 'Tomar foto', "tap refresh for today's pick.": 'Toca actualizar para ver la sugerencia de hoy.',
    'tap to compare to a different photo': 'Toca para comparar con otra foto',
    "tap to switch the day filter to today's split": 'Toca para cambiar el filtro al día de hoy',
    "this week's layout": 'Plan de esta semana', "this week's objectives": 'Objetivos de esta semana',
    'today is →': 'Hoy es →', "today's session": 'Sesión de hoy', "today's weight": 'Peso de hoy', "today's workout": 'Entreno de hoy',
    'training': 'Entreno', 'trend (last 10 sessions)': 'Tendencia (últimas 10 sesiones)', 'units': 'Unidades',
    'weight': 'Peso', 'weight (kg)': 'Peso (kg)', 'last 30d': 'últimos 30 d', 'sets': 'sets',
    'to add one.': 'para añadir una.', 'to build one.': 'para crear una.',
    'to jump the cycle to a different starting day.': 'para mover el ciclo a otro día de inicio.',
    '— optional, suggested on these days': '— opcional, sugerido estos días', '7-day avg': 'Promedio 7 días',
    'add a rep': 'Añadir una rep', 'add weight': 'Añadir peso', 'confirm delete?': '¿Confirmar eliminación?',
    'done for today!': '¡Listo por hoy!', 'delete this exercise and all its logs?': '¿Eliminar este ejercicio y todos sus registros?',
    'delete this log?': '¿Eliminar este registro?', 'edit exercise': 'Editar ejercicio', 'edit routine': 'Editar rutina',
    'keep both': 'Conservar ambos', 'move down': 'Bajar', 'move up': 'Subir', 'new day': 'Nuevo día',
    'new day name:': 'Nombre del nuevo día:', 'new gym name:': 'Nombre del nuevo gimnasio:', 'push for more': 'Sube la carga',
    'rest day': 'Día de descanso', 'skip this one': 'Omitir este', 'weekly rhythm updated': 'Ritmo semanal actualizado',
    'easy volume': 'Volumen fácil', 'long session': 'Sesión larga', 'best reps': 'Mejores reps',
    'e.g. incline db press': 'p. ej. Press inclinado con mancuernas', 'e.g. push day a': 'p. ej. Push A',
    /* ---- nombres de tus hábitos (solo lo que se ve; tus datos no cambian) ---- */
    'slept early & woke early': 'Dormir y despertar temprano', 'brush teeth (am + pm)': 'Lavarme los dientes (mañana + noche)',
    '1h focused productivity': '1h de productividad', 'screen time under 6h': 'Pantalla menos de 6 h',
    'plan the day': 'Planear el día', 'walk the dog (am + pm)': 'Pasear al perro (mañana + noche)',
    'no phone first 30 min': 'Sin celular los primeros 30 min', 'no porn': 'Sin ...', 'no fap': 'Sin fap',
    'read': 'Leer', 'stretching (morning + night)': 'Estirar (mañana + noche)',
    /* ---- Salud ---- */
    'add to stack': 'Añadir al stack', 'all caught up — keep it rolling': 'Todo al día: sigue así', 'analyze': 'Analizar',
    "anything i should know? (e.g. 'made with olive oil', 'this is half a portion')": '¿Algo que deba saber? (p. ej. "hecho con aceite de oliva", "es media porción")',
    'anytime': 'Cualquier hora', 'choose from library': 'Elegir de la biblioteca', 'configure targets': 'Configurar metas',
    'connect whoop': 'Conectar WHOOP', 'daily stack': 'Stack diario', 'daily stack — customizable template': 'Salud — Row',
    'disconnect': 'Desconectar', 'dose (e.g. 1 cap)': 'Dosis (p. ej. 1 cáps.)', 'energy': 'Energía', 'evening': 'Noche',
    'go to cronometer import →': 'Ir a importar de Cronometer →',
    'import your cronometer diary export to see your daily nutrition score, macros, and micros here.': 'Importa tu diario exportado de Cronometer para ver aquí tu puntuación de nutrición, macros y micros.',
    'link your account to see live recovery, sleep, and strain.': 'Vincula tu cuenta para ver recuperación, sueño y esfuerzo en vivo.',
    'lunch': 'Comida', 'macros': 'Macros', 'micros': 'Micros', 'morning': 'Mañana', 'name (e.g. b-complex)': 'Nombre (p. ej. complejo B)',
    'not connected': 'No conectado', 'nutrition targets & scoring': 'Metas y puntuación de nutrición', 'other': 'Otro',
    'recovery': 'Recuperación', 'reset to defaults': 'Restablecer valores', 'resp': 'Resp.', 'scan food with ai': 'Escanear comida con IA',
    'score': 'Puntuación', 'sleep': 'Sueño', 'strain': 'Esfuerzo', 'sync cronometer data': 'Sincronizar datos de Cronometer',
    'tap each as you take it': 'Toca cada uno al tomarlo', 'total weight': 'Peso total', 'water tracker': 'Registro de agua',
    'mark taken': 'Marcar como tomado', '↓ running low': '↓ Se está acabando',
    '// editable template · all data stays in your browser': 'Plantilla editable · todos los datos se quedan en tu navegador',
    /* ---- Hábitos ---- */
    'advanced ▾': 'Avanzado ▾', 'advanced ▴': 'Avanzado ▴', 'allowed / week': 'Permitido / semana',
    'auto-import from': 'Importar automático de', 'build': 'Construir', 'consistency': 'Constancia', 'daily goal': 'Meta diaria',
    'daily penalty': 'Penalización diaria', 'delete habit': 'Eliminar hábito', 'frequency': 'Frecuencia', 'habits': 'Hábitos',
    'i want to': 'Quiero', 'loading…': 'Cargando…', 'manage habits': 'Administrar hábitos',
    'missing this habit on any day flags it in the daily summary — no partial credit toward it.': 'Si fallas este hábito un día, aparece en el resumen diario: no hay crédito parcial.',
    'new habit': 'Nuevo hábito', 'none': 'Ninguno', 'operator': 'Operador', 'points': 'Puntos', 'quit': 'Dejar',
    'saved ✓': 'Guardado ✓', 'source': 'Fuente', 'special behavior': 'Comportamiento especial', 'specific days': 'Días específicos',
    'threshold': 'Umbral', "today's habits": 'Hábitos de hoy', 'unit': 'Unidad', 'weekly limit': 'Límite semanal',
    'weekly penalty': 'Penalización semanal', 'x times per week': 'X veces por semana', 'zero tolerance': 'Tolerancia cero',
    'e.g. read': 'p. ej. Leer', 'times / week': 'veces / semana', 'crushing it': 'Rompiéndola', 'room to improve': 'Hay margen de mejora',
    'rough day': 'Día difícil', 'not done': 'No hecho', 'training session completed': 'Sesión de entreno completada',
    'water completion %': 'Agua completada %', 'cronometer calories %': 'Calorías Cronometer %', 'cronometer protein %': 'Proteína Cronometer %',
    'edit habit': 'Editar hábito',
    'aim for 5-10 clean reps, once you hit 10+, push for more': 'Busca 5–10 reps limpias. Cuando llegues a 10+, sube la carga.',
    'aim for 5-10 clean reps. once you hit 10+, push for more': 'Busca 5–10 reps limpias. Cuando llegues a 10+, sube la carga.',
    'no past workouts yet': 'Aún no hay entrenos pasados.', 'no activities logged yet': 'Aún no hay actividades registradas.',
    'no scans yet — take a photo above to try it': 'Aún no hay escaneos: toma una foto arriba para probar.',
    "add row to your home screen to get daily check-in notifications — safari tabs can't receive them in the background on ios": 'Añade Row a tu pantalla de inicio para recibir avisos diarios: las pestañas de Safari no pueden recibirlos en segundo plano en iOS.', 'nothing logged yet today': 'Aún no hay nada registrado hoy', 'nothing logged yet': 'Aún no hay nada registrado',
    /* ---- Tendencias ---- */
    'body weight': 'Peso corporal', 'find patterns': 'Buscar patrones', 'habits — daily completion %': 'Hábitos: cumplimiento diario %',
    'nutrition — protein & calories': 'Nutrición: proteína y calorías', 'strength — sessions per week': 'Fuerza: sesiones por semana',
    "today's score": 'Puntuación de hoy', 'trends': 'Tendencias', 'trends · dashboard': 'Tendencias', 'whoop — recovery & sleep': 'WHOOP: recuperación y sueño',
    'weekly review': 'Resumen semanal', 'activities — distance & pace per session': 'Actividades: distancia y ritmo por sesión',
    'could not load whoop data': 'No se pudieron cargar los datos de WHOOP', 'cronometer not connected': 'Cronometer no conectado',
    'no cronometer data synced in this range': 'No hay datos de Cronometer en este rango',
    'no whoop data synced in this range': 'No hay datos de WHOOP en este rango',
    'no distance-based activities logged in this range': 'No hay actividades con distancia en este rango',
    'no habits logged in this range': 'No hay hábitos registrados en este rango',
    'no sessions with both distance and duration in this range': 'No hay sesiones con distancia y duración en este rango',
    'no strength sessions logged in this range': 'No hay sesiones de fuerza en este rango',
    'no weight logged in this range': 'No hay peso registrado en este rango',
    'not enough data to score any day in this range': 'No hay datos suficientes para puntuar ningún día en este rango',
    'whoop not connected': 'WHOOP no conectado', 'calories %': 'Calorías %', 'habits %': 'Hábitos %', 'protein %': 'Proteína %',
    'recovery %': 'Recuperación %', 'sleep %': 'Sueño %',
    'analyzing your data across all domains… this can take a few seconds.': 'Analizando tus datos de todas las áreas… puede tardar unos segundos.',
    'reviewing your last 7 days… this can take a few seconds.': 'Revisando tus últimos 7 días… puede tardar unos segundos.'
  };
  /* textos largos: se reconocen por el inicio */
  (function () { var N = {}; Object.keys(D).forEach(function (k) { N[k.replace(/\s+/g, ' ').replace(/\.$/, '')] = D[k]; }); D = N; })();
  var LONG_AJ = [
    [/^Turns off the chat button/, 'Apaga el botón de chat en toda la app y deja de llamar al asistente de IA: sirve para no gastar en la API sin perder lo que ya le pediste recordar ni las otras funciones de IA (Plan my day, objetivos semanales, sesión de hoy, escanear comida con IA). Todo lo demás sigue funcionando normal.'],
    [/^Sets the wake\/sleep window/, 'Define la ventana de despertar y dormir del anillo de "tiempo despierto" en Hoy. No afecta la Puntuación de hoy, Hábitos, Entreno, Cronometer, Calendario ni el Suplementos: esos usan la hora de "El día termina a las" de arriba.'],
    [/^Each day can have its own wake/, 'Cada día puede tener su propia ventana de despertar y dormir (por ejemplo, desvelarte más en fin de semana). Si la hora de dormir es antes que la de despertar (como 1:00 a.m.), cuenta como "después de medianoche".'],
    [/^How many minutes you can train each day/, 'Cuántos minutos puedes entrenar cada día y qué disciplinas se pueden (por ejemplo, sin alberca ese día). Lo usan la sesión de hoy y los objetivos semanales para no recomendar algo que no cabe. Deja los minutos en blanco si no hay límite. Los cambios se guardan solos.'],
    [/^A fixed weekly pattern you define once/, 'Un patrón semanal fijo que defines una vez: qué disciplina y tipo de sesión toca cada día (por ejemplo, martes: correr fácil, sábado: correr largo). La sesión de hoy y la página Plan lo siguen. Deja un día vacío para no fijarlo. Los cambios se guardan solos.'],
    [/^Carb\/fluid\/gel guidance/, 'Guía de carbohidratos y líquidos para sesiones de 60+ minutos, calculada en código (sin IA). Es solo una estimación de referencia, no consejo médico. Los cambios se guardan solos.'],
    [/^The manual habit list and each habit/, 'La lista de hábitos manuales y los puntos de cada uno (nivel 2 de la puntuación diaria) se manejan en su propia pantalla.'],
    [/^Logged in Training/, 'Se registran en Entreno → Actividades. Apaga "Recomendable" en lo que deba quedar solo como registro (por ejemplo, voleibol): los objetivos y la sesión de hoy solo sugieren tipos recomendables.'],
    [/^Set via the chat/, 'Se crean desde el chat ("no correr esta semana", etc.) y las respetan los objetivos, la sesión de hoy y el plan. Termina una antes de tiempo aquí si ya no aplica.'],
    [/^A casual PIN, not real security/, 'Un PIN casual, no seguridad real: solo basta para que nadie vea tu app en un teléfono desbloqueado.']
  ];
  var LONG = [
    [/^A holistic recap of your last 7 days/i, 'Un resumen integral de tus últimos 7 días: puntuación, hábitos, peso, nutrición, WHOOP, fuerza, actividades y finanzas si están sincronizadas. Lo que salió bien y lo que no, con tus números reales de la semana.'],
    [/^Looks for real correlations/i, 'Busca correlaciones reales entre todo lo anterior (puntuación, hábitos, peso, nutrición, WHOOP, fuerza y actividades) con tus propios datos del rango elegido. Algo que ninguna app por separado, como Cronometer o WHOOP, podría ver.'],
    [/^Today's Score, body weight, nutrition/i, 'Puntuación de hoy, peso corporal, nutrición y recuperación/sueño de WHOOP a lo largo del tiempo. Los huecos en una línea significan que ese día no se registró ni sincronizó nada: nunca se inventa ni se interpola un valor.'],
    [/^Set your min\/max range/i, 'Define el rango mínimo/máximo y el peso en puntos de cada métrica. Los pesos deben sumar 100. También puedes añadir tus propios nutrientes: vincúlalos a una columna de tu CSV con cualquier texto que aparezca en ella.'],
    [/^⚠️ AI estimate from a photo/i, '⚠️ Estimación de IA a partir de una foto: puede tener errores grandes, sobre todo en micros como yodo, manganeso u omega-3. No se suma a tus totales de Cronometer de arriba; es un registro aparte.']
  ];
  Object.assign(D, {
    'general settings': 'Ajustes', 'user profile': 'Perfil', 'day ends at': 'El día termina a las', 'timezone': 'Zona horaria',
    'auto-detect': 'Detectar automáticamente', 'chat': 'Chat', 'chat enabled': 'Chat activado', 'schedule': 'Horario',
    'set wake/sleep times per day ▾': 'Definir despertar y dormir por día ▾', 'set wake/sleep times per day ▴': 'Definir despertar y dormir por día ▴',
    'mon': 'Lun', 'tue': 'Mar', 'wed': 'Mié', 'thu': 'Jue', 'fri': 'Vie', 'sat': 'Sáb', 'sun': 'Dom',
    'training availability': 'Disponibilidad para entrenar', 'set weekly availability ▾': 'Definir disponibilidad semanal ▾', 'set weekly availability ▴': 'Definir disponibilidad semanal ▴',
    'clear override': 'Quitar cambio de hoy', 'preferred long-session day': 'Día preferido para la sesión larga', 'no preference': 'Sin preferencia',
    'monday': 'Lunes', 'tuesday': 'Martes', 'wednesday': 'Miércoles', 'thursday': 'Jueves', 'friday': 'Viernes', 'saturday': 'Sábado', 'sunday': 'Domingo',
    'weekly rhythm': 'Ritmo semanal', 'set weekly rhythm ▾': 'Definir ritmo semanal ▾', 'set weekly rhythm ▴': 'Definir ritmo semanal ▴',
    'next weeks preview ▾': 'Vista previa de las próximas semanas ▾', 'next weeks preview ▴': 'Vista previa de las próximas semanas ▴',
    'fueling': 'Combustible', 'set fueling rules ▾': 'Definir reglas de combustible ▾', 'set fueling rules ▴': 'Definir reglas de combustible ▴',
    'category weights (daily score)': 'Peso de cada categoría (puntuación diaria)', 'habits': 'Hábitos', 'training': 'Entreno', 'nutrition': 'Nutrición',
    'daily stack': 'Suplementos', 'sums to 100': 'Suma 100', 'habits & points': 'Hábitos y puntos', 'manage habits →': 'Administrar hábitos →',
    'activity types': 'Tipos de actividad', 'loading…': 'Cargando…', '+ add activity type': '+ Añadir tipo de actividad',
    'active training restrictions': 'Restricciones de entreno activas', 'no active restrictions': 'No hay restricciones activas', 'end early': 'Terminar',
    'app lock': 'Bloqueo de la app', 'change pin': 'Cambiar PIN', 'saved ✓': 'Guardado ✓'
  });
  Object.assign(D, {
    /* ---- Finanzas ---- */
    'net worth': 'Patrimonio', 'total net worth': 'Patrimonio total', 'all-time': 'Histórico', 'all-time high': 'Máximo', 'all-time low': 'Mínimo', 'allocation': 'Distribución', 'flat': 'Sin cambio', 'snapshots': 'Registros', 'recent activity': 'Actividad reciente', 'no activity yet — add your first account': 'Sin actividad. Agrega tu primera cuenta.', 'bank accounts': 'Cuentas de banco', 'stocks / investments': 'Inversiones', 'crypto': 'Cripto', 'other assets': 'Otros bienes', 'no accounts yet': 'Aún no hay cuentas', 'add an account to see your breakdown': 'Agrega una cuenta para ver la distribución', 'add or edit an asset to start tracking your net worth over time': 'Agrega o edita un bien para seguir tu patrimonio.', 'active subscriptions': 'Suscripciones activas', 'subs': 'Suscripciones', 'monthly burn': 'Gasto mensual', 'monthly': 'Mensual', 'yearly': 'Anual', 'weekly': 'Semanal', 'renews': 'Se renueva', 'no subscriptions yet': 'Aún no hay suscripciones', 'incoming orders': 'Pedidos en camino', 'items on the way': 'Artículos en camino', 'nothing on the way': 'Nada en camino', 'orders': 'Pedidos', '+ add order': '+ Agregar pedido', '+ new order': '+ Nuevo pedido', 'auto-deduct': 'Descontar solo', 'wishlist': 'Deseos', 'wishlist total': 'Total de deseos', 'your wishes': 'Tus deseos', 'no wishes yet': 'Aún no hay deseos', '+ add an item': '+ Agregar artículo', '0 items': '0 artículos', '% of net worth': '% del patrimonio', 'add net worth first to see this as a %': 'Agrega tu patrimonio para verlo en %', 'add accounts in net worth first to see this as a %': 'Agrega cuentas en Patrimonio para verlo en %', 'type a cost — preview will show what % of net worth it takes': 'Escribe un costo y verás qué % del patrimonio es.', 'live rate unavailable —': 'Sin tipo de cambio en vivo:', 'live rate unavailable — set manually:': 'Sin tipo de cambio en vivo. Ponlo a mano:', 'live rate unavailable — using manual rate:': 'Sin tipo de cambio en vivo. Uso el tuyo:', 'account name': 'Nombre de la cuenta', 'amount': 'Monto', 'asset name': 'Nombre del bien', 'coin / wallet': 'Moneda o cartera', 'cost': 'Costo', 'item (e.g. new iphone)': 'Artículo (ej. tenis)', 'item name (e.g. new iphone pro max)': 'Artículo (ej. tenis)', 'service (e.g. netflix)': 'Servicio (ej. Netflix)', 'stock / fund': 'Acción o fondo', 'value': 'Valor', 'add anything you\'re saving for — the dashboard will calculate what % of your net worth it\'d cost': 'Agrega algo para lo que estés ahorrando y verás qué % de tu patrimonio cuesta.', 'log an order above. pick the account it comes out of, the expected arrival date, and the dashboard will show what % of your net worth it costs': 'Anota arriba un pedido, de qué cuenta sale y cuándo llega.', 'finances': 'Finanzas',
    'push': 'Push', 'pull': 'Pull', 'legs': 'Legs', 'explosive': 'Explosive', 'full body': 'Full Body', 'no strength today': 'Sin fuerza hoy', 'start here': 'Empieza aquí', 'protein %': 'Proteína %', 'calories %': 'Calorías %', 'recovery %': 'Recuperación %', 'sleep %': 'Sueño %', 'remove': 'Quitar', 'auto': 'Auto',
    'rest': 'Descanso', 'easy': 'Fácil', 'interval': 'Intervalos', 'long': 'Largo', 'brick': 'Brick', 'week': 'Semana', 'easy merged': 'fácil combinado',
    '+ add a second session': '+ Añadir una segunda sesión', 'long run cap': 'Tope de carrera larga',
    '+ add a date-range override': '+ Añadir un cambio por rango de fechas',
    '⚠ leg-load conflict: a hard run session the same day as legs/explosive strength': '⚠ Choque de carga de piernas: correr fuerte el mismo día que piernas o fuerza explosiva',
    'gel size (g carbs/gel)': 'Tamaño del gel (g de carbos por gel)', 'max carbs — hard cap (g/h)': 'Máx. de carbos: tope (g/h)',
    'carbs 60-90min, easy (g/h)': 'Carbos 60–90 min, fácil (g/h)', 'carbs 90-150min, easy (g/h)': 'Carbos 90–150 min, fácil (g/h)',
    'carbs 60-90min, hard (g/h)': 'Carbos 60–90 min, fuerte (g/h)', 'carbs 90-150min, hard (g/h)': 'Carbos 90–150 min, fuerte (g/h)',
    'fluid (ml/h)': 'Líquido (ml/h)', 'sodium applies from (session min)': 'Sodio desde (min de sesión)',
    'after, carbs (g per kg bodyweight)': 'Después: carbos (g por kg de peso)', 'after, protein (g per kg bodyweight)': 'Después: proteína (g por kg de peso)'
  });
  var DAYES = { mon: 'lunes', tue: 'martes', wed: 'miércoles', thu: 'jueves', fri: 'viernes', sat: 'sábado', sun: 'domingo', monday: 'lunes', tuesday: 'martes', wednesday: 'miércoles', thursday: 'jueves', friday: 'viernes', saturday: 'sábado', sunday: 'domingo' };
  var DISC = { run: 'Correr', bike: 'Bici', swim: 'Nado', strength: 'Fuerza' };
  var KIND = { easy: 'Fácil', interval: 'Intervalos', long: 'Largo', brick: 'Brick', technique: 'Técnica', pace: 'Ritmo', recovery: 'Recuperación', 'full body': 'Full Body', fullbody: 'Full Body', rest: 'Descanso' };
  LONG_AJ.push([/^Tell the chat what you want to work toward/i, 'Pídele a Claude tu meta (por ejemplo, subir 3 kg en 6 semanas) y arma un plan con revisiones semanales.'],
    [/^The plan above is the one with the most recent start date/i, 'Arriba está el plan más reciente. Este también sigue activo: complétalo o abandónalo cuando quieras. No se borró nada.']);
  LONG_AJ.forEach(function (x) { LONG.push(x); });
  var MONTH = { morning: 'la mañana', evening: 'la noche', midday: 'el mediodía', lunch: 'la comida', anytime: 'cualquier hora' };
  var P = [
    [/^(BOTTLES|GLASSES|OZ|ML) DRANK (.+)$/i, function (m) { var u = {bottles:'BOTELLAS',glasses:'VASOS',oz:'OZ',ml:'ML'}[m[1].toLowerCase()]; var d = m[2].toUpperCase(); d = d === 'TODAY' ? 'HOY' : d === 'YESTERDAY' ? 'AYER' : d; return u + ' TOMADAS ' + d; }],
    [/^(\d+) \/ (\d+) — (under target|target hit)\.$/i, function (m) { return m[1] + ' / ' + m[2] + (m[3].toLowerCase() === 'target hit' ? ': meta cumplida.' : ': por debajo de la meta.'); }],
    [/^(\d+) to go\. Pacing well\.$/i, function (m) { return 'Faltan ' + m[1] + '. Buen ritmo.'; }],
    [/^Base \((\d+) (kg|lb) × 35 ml\)$/i, function (m) { return 'Base (' + m[1] + ' ' + m[2] + ' × 35 ml)'; }],
    [/^\+ Exercise \((.+) h\/wk\)$/i, function (m) { return '+ Ejercicio (' + m[1] + ' h/sem)'; }],
    [/^\+ Caffeine \((.+) mg\/day\)$/i, function (m) { return '+ Cafeína (' + m[1] + ' mg/día)'; }],
    [/^(\d+) day streak$/i, function (m) { return m[1] + (m[1] === '1' ? ' día de racha' : ' días de racha'); }],
    [/^Not enough data to score any day in this range · (\d+) with nothing logged$/i, function (m) { return 'Sin datos para calificar · ' + m[1] + ' días sin registros'; }],
    [/^(\d+) of (\d+) days logged$/i, function (m) { return m[1] + ' de ' + m[2] + ' días registrados'; }],
    [/^(\d+) of (\d+) days with recovery data$/i, function (m) { return m[1] + ' de ' + m[2] + ' días con datos'; }],
    [/^(\d+) of (\d+) days synced(?: —.*)?$/i, function (m) { return m[1] + ' de ' + m[2] + ' días con datos'; }],
    [/^(\d+) sessions? across (\d+) weeks?$/i, function (m) { return m[1] + (m[1] === '1' ? ' sesión' : ' sesiones') + ' en ' + m[2] + (m[2] === '1' ? ' semana' : ' semanas'); }],
    [/^(\d+) sessions? with (distance logged|pace data)$/i, function (m) { return m[1] + (m[1] === '1' ? ' sesión' : ' sesiones'); }],
    [/^(\d+) logged entr(?:y|ies)$/i, function (m) { return m[1] + (m[1] === '1' ? ' registro' : ' registros'); }],
    [/^(\d+) of (\d+) sessions$/i, function (m) { return m[1] + ' de ' + m[2] + ' sesiones'; }],
    [/^(\d+) entries$/i, function (m) { return m[1] + ' registros'; }],
    [/^(\d+) photos?$/i, function (m) { return m[1] + (m[1] === '1' ? ' foto' : ' fotos'); }],
    [/^([\d.,]+) kg lifted$/i, function (m) { return m[1] + ' kg levantados'; }],
    [/^(\d+) sets?$/i, function (m) { return m[1] + (m[1] === '1' ? ' set' : ' sets'); }],
    [/^(\d+) days? ago$/i, function (m) { return 'hace ' + m[1] + (m[1] === '1' ? ' día' : ' días'); }],
    [/^Goal: (\d+) times?$/i, function (m) { return 'Meta: ' + m[1] + (m[1] === '1' ? ' vez' : ' veces'); }],
    [/^Goal: (.+)$/i, function (m) { return 'Meta: ' + m[1]; }],
    [/^(\d+) of (\d+) manual habits logged (\S+)(?: · (\d+) auto-tracked habits? scored on Main)?(.*)$/i, function (m) { var dw = /^today$/i.test(m[3]) ? 'hoy' : m[3]; return m[1] + ' de ' + m[2] + ' hábitos manuales registrados ' + dw + (m[4] ? ' · ' + m[4] + (m[4] === '1' ? ' hábito automático' : ' hábitos automáticos') + ' puntuado' + (m[4] === '1' ? '' : 's') + ' en Principal' : '') + m[5]; }],
    [/^(\d+) auto-tracked habits? not shown here — see Today's Score on Main for those\.$/i, function (m) { return m[1] + (m[1] === '1' ? ' hábito automático no se muestra aquí' : ' hábitos automáticos no se muestran aquí') + ': míralos en la Puntuación de hoy.'; }],
    [/^(\d+) of (\d+) manual habits logged today$/i, function (m) { return m[1] + ' de ' + m[2] + ' hábitos manuales registrados hoy'; }],
    [/^(\d+) \/ (\d+) taken today · resets at (.+)$/i, function (m) { return m[1] + ' / ' + m[2] + ' tomados hoy · se reinicia a las ' + m[3]; }],
    [/^— \/ — taken today · resets at day-end$/i, function () { return '— / — tomados hoy · se reinicia al terminar el día'; }],
    [/^(.+) — missed (\w+) dose$/i, function (m) { return m[1] + ' — dosis de ' + (MONTH[m[2].toLowerCase()] || m[2]) + ' omitida'; }],
    [/^(\d+) of (\d+) days scored · (\d+) with nothing logged$/i, function (m) { return m[1] + ' de ' + m[2] + ' días puntuados · ' + m[3] + ' sin registros'; }],
    [/^([\d.,]+) of ([\d.,]+) km$/i, function (m) { return m[1] + ' de ' + m[2] + ' km'; }],
    [/^(TODAY · )?(SUN|MON|TUE|WED|THU|FRI|SAT), (JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC) (\d+)$/i, function (m) { var d = { sun: 'dom', mon: 'lun', tue: 'mar', wed: 'mié', thu: 'jue', fri: 'vie', sat: 'sáb' }, mo = { jan: 'ene', feb: 'feb', mar: 'mar', apr: 'abr', may: 'may', jun: 'jun', jul: 'jul', aug: 'ago', sep: 'sep', oct: 'oct', nov: 'nov', dec: 'dic' }; return (m[1] ? 'Hoy · ' : '') + d[m[2].toLowerCase()] + ', ' + m[4] + ' ' + mo[m[3].toLowerCase()]; }],
    [/^(Build|Quit) · .+ pts(?: · .+)*$/i, function (m) {
      return m[0].split(' · ').map(function (x) {
        var r;
        if (/^build$/i.test(x)) return 'Construir'; if (/^quit$/i.test(x)) return 'Dejar'; if (/^daily$/i.test(x)) return 'Diario';
        if ((r = x.match(/^(\d+)x\/week$/i))) return r[1] + 'x/sem';
        if ((r = x.match(/^Goal (\d+) times?$/i))) return 'Meta ' + r[1] + (r[1] === '1' ? ' vez' : ' veces');
        if ((r = x.match(/^Goal (\d+)$/i))) return 'Meta ' + r[1];
        if (/^Zero tolerance$/i.test(x)) return 'Tolerancia cero';
        if ((r = x.match(/^Cap (\d+)\/wk$/i))) return 'Tope ' + r[1] + '/sem';
        if (/^Auto: WHOOP Sleep %$/i.test(x)) return 'Auto: % de sueño WHOOP';
        return x;
      }).join(' · ');
    }],
    [/^(\d+) \/ (\d+)$/i, null]
  ];
  P.pop();
  P.push([/^(Run|Bike|Swim|Strength) · (.+)$/i, function (m) { var k = m[2].toLowerCase(); return DISC[m[1].toLowerCase()] + ' · ' + (KIND[k] || m[2]); }]);
  P.push([/^⚠ Hard session \(interval\/long\) back-to-back with (\w+)$/i, function (m) { return '⚠ Sesión dura (intervalos/largo) pegada con ' + (DAYES[m[1].toLowerCase()] || m[1]); }]);
  P.push([/^Long run cap: (.+) default, no date overrides$/i, function (m) { return 'Tope de carrera larga: ' + m[1] + ' por defecto, sin cambios por fechas'; }]);
  P.push([/^(?:Run|Bike|Swim|Strength) \d+ sessions?.*$/i, function (m) { return m[0].replace(/\bRun\b/g, 'Correr').replace(/\bBike\b/g, 'Bici').replace(/\bSwim\b/g, 'Nado').replace(/\bStrength\b/g, 'Fuerza').replace(/\bsessions\b/g, 'sesiones').replace(/\bsession\b/g, 'sesión').replace(/\bFullbody\b/gi, 'Full Body'); }]);
  Object.assign(D, {
    'net worth activity': 'Actividad', 'yest': 'ayer', 'slice': 'parte', 'no account linked': 'Sin cuenta ligada',
    'auto-deduct on': 'Descuento automático: sí', 'auto-deduct off': 'Descuento automático: no', '/ month': 'al mes', 'no arrival': 'sin fecha',
    'undo': 'Deshacer', '− deduct from net worth': '− Descontar del patrimonio', 'deduct': 'Descontar', '· not enough': '· no alcanza',
    '· add net worth first to see %': '· agrega patrimonio para ver el %', 'add at least one net worth account before deducting': 'Agrega al menos una cuenta antes de descontar.', 'pick a "from account" first (use the ✏ edit button) so the deduction knows where to take the money from': 'Primero elige una cuenta (con el lápiz ✏) para saber de dónde descontar.', 'pick a "from account" — auto-deduct needs somewhere to take the money from': 'Elige una cuenta: el descuento automático necesita saber de dónde sale.',
    'pick a "from account" first — auto-deduct needs to know where to take the money from': 'Primero elige una cuenta: el descuento automático necesita saber de dónde sale.', 'that account doesn\'t have enough — deduct anyway? (it will go negative)': 'Esa cuenta no tiene suficiente. ¿Descontar de todos modos? Quedará en negativo.', 'that account no longer exists. refresh the chooser': 'Esa cuenta ya no existe. Vuelve a abrir la lista.', 'back to dashboard': 'Regresar',
    'tap to rename': 'Toca para cambiar el nombre', 'tap to edit · type +500 to add, -200 to subtract, or a new total': 'Toca para editar: +500 suma, -200 resta, o escribe el total nuevo', 'auto-deduct from the linked account on each renewal': 'Descontar de la cuenta ligada en cada renovación', 'next renewal date': 'Próxima renovación',
    'which net worth account to deduct from': 'De qué cuenta descontar', 'which net worth account this comes out of': 'De qué cuenta sale', 'expected arrival date': 'Fecha de llegada', 'sections': 'Secciones',
    'bank': 'Banco', 'stocks': 'Inversiones', 'subs/yr': 'Suscripciones al año', 'pick a gym and day above': 'Elige gimnasio y día arriba.',
    'last 3 days': 'últimos 3 días', 'water progress': 'Avance de agua', 'log one drink': 'Anotar una bebida', 'undo last': 'Deshacer la última',
    'delete activity': 'Eliminar actividad', 'enter a weight': 'Escribe un peso.', 'pick a rep count': 'Elige cuántas reps.', 'both': 'Ambos',
    'name is required': 'Falta el nombre.', 'pick a gym': 'Elige un gimnasio.', 'pick a day': 'Elige un día.', 'need at least one day in the cycle': 'El ciclo necesita al menos un día.',
    '· drop 1 set per exercise': '· quita 1 set por ejercicio', '+ add set': '+ Añadir set', 'no exercises yet — add one below': 'Aún no hay ejercicios. Añade uno abajo.', 'no exercises yet': 'Aún no hay ejercicios.',
    'give this routine a name first': 'Primero ponle nombre a la rutina.', 'add at least one exercise first': 'Primero añade al menos un ejercicio.', 'logged ✓': 'Registrado ✓', 'you need at least one gym': 'Necesitas al menos un gimnasio.',
    'you need at least one day': 'Necesitas al menos un día.', 'replace all current data with the imported file? this cannot be undone': '¿Reemplazar TODOS tus datos con el archivo? No se puede deshacer.', 'replace all current data with the imported file?': '¿Reemplazar TODOS tus datos con el archivo?', 'delete everything (logs, edits, gyms, days)? this cannot be undone': '¿Borrar TODO (registros, cambios, gimnasios y días)? No se puede deshacer.',
    'wipe all water logs and settings? this cannot be undone': '¿Borrar todo el registro de agua y sus ajustes? No se puede deshacer.', '(no lift data)': '(sin datos de pesas)', 'phone storage is full — delete some older progress photos before adding a new one': 'El teléfono no tiene espacio. Borra fotos de progreso viejas antes de añadir otra.', 'camera unavailable. use "from library" instead': 'La cámara no está disponible. Usa "De la biblioteca".',
    '· no change': '· sin cambio', 'need at least one other photo to compare': 'Necesitas otra foto para comparar.', 'running': 'Correr', 'swimming': 'Nadar',
    'cycling': 'Bici', 'walking': 'Caminar', 'workout': 'Entreno', 'merge': 'Unir',
    'nothing new to import': 'No hay nada nuevo que importar.', 'new type': 'Tipo nuevo', 'connect whoop on the health page first': 'Primero conecta WHOOP en Recuperación.', 'everything from the last 7 days is already imported or skipped': 'Lo de los últimos 7 días ya está importado u omitido.',
    'no whoop workouts found in the last 7 days': 'No hay entrenos de WHOOP en los últimos 7 días.', 'garmin is not set up on the server yet (missing key)': 'Garmin no está configurado en el servidor (falta la clave).', 'garmin rejected the key. it may have expired: create a new one in garmin connect': 'Garmin rechazó la clave. Quizá venció: crea otra en Garmin Connect.', 'unlock row first (dashboard secret missing)': 'Falta la clave del dashboard en este navegador.',
    'could not get your garmin activities. try again in a moment': 'No pude leer tus actividades de Garmin. Intenta de nuevo en un momento.', 'no garmin activities found in the last 7 days': 'No hay actividades de Garmin en los últimos 7 días.', 'imported from garmin': 'Importado de Garmin', 'imported from whoop': 'Importado de WHOOP',
    'imported': 'Importado', 'dismiss': 'Cerrar', 'enter a count first': 'Primero escribe la cantidad.', 'enter a duration first': 'Primero escribe la duración.',
    'enter a distance and duration first': 'Primero escribe distancia y duración.', 'set your dashboard secret first': 'Falta la clave del dashboard en este navegador.', 'set your dashboard secret first (on the cronometer page) to use ai features': 'Falta la clave del dashboard en este navegador.', 'set your dashboard secret first (on the cronometer page)': 'Falta la clave del dashboard en este navegador.',
    'session': 'Sesión', 'knee': 'Rodilla', 'ankle': 'Tobillo', 'shin': 'Espinilla',
    'hip': 'Cadera', 'shoulder': 'Hombro', 'lower back': 'Espalda baja', 'area': 'Zona',
    'severity': 'Intensidad', 'describe the area': 'Describe la zona', 'advanced': 'Avanzado', 'no cronometer data synced for this day': 'Sin datos de Cronometer este día',
    '— no data synced': '— sin datos', 'no macro metrics configured': 'No hay macros configurados', 'no micro metrics configured': 'No hay micros configurados', 'label': 'Etiqueta',
    'cholesterol': 'Colesterol', 'sodium': 'Sodio', 'fiber': 'Fibra', 'sugars': 'Azúcares',
    'starch': 'Almidón', 'fructose': 'Fructosa', 'protein': 'Proteína', 'carbs': 'Carbs',
    'calcium': 'Calcio', 'iron': 'Hierro', 'potassium': 'Potasio', 'magnesium': 'Magnesio',
    'manganese': 'Manganeso', 'copper': 'Cobre', 'iodine': 'Yodo', 'zinc': 'Zinc',
    'supplements': 'Suplementos', 'custom': 'Personalizado', 'could not read that photo': 'No pude leer esa foto.', 'scan': 'Escanear',
    'analyzing photo — this can take a few seconds…': 'Analizando la foto. Tarda unos segundos…', 'no fixed window': 'Sin horario fijo', 'not ordered': 'sin pedir', 'stack': 'juntos',
    'water-soluble — split if over 500mg': 'Soluble en agua: divídela si pasas de 500 mg', 'fat-soluble — take with biggest meal': 'Soluble en grasa: tómala con tu comida más grande', 'fat-soluble — with biggest meal': 'Soluble en grasa: con tu comida más grande', '30–60 min before bed — sleep helper': '30–60 min antes de dormir',
    'activity (training hours per week)': 'Actividad (horas de entreno por semana)', '~1 cup of coffee = 95mg · espresso shot = 75mg · energy drink = 160mg. above 200mg/day starts to add a small water requirement': '1 café ≈ 95 mg · 1 espresso ≈ 75 mg · 1 bebida energética ≈ 160 mg. Arriba de 200 mg al día sube un poco tu meta de agua.', 'search to add': 'Buscar para añadir', 'each substance bumps your daily water target. includes adhd stims, diuretics, decongestants, nicotine, alcohol, and a few others': 'Algunos medicamentos y sustancias suben un poco tu meta de agua.',
    'type a name (adderall, concerta, lithium…)': 'Escribe un nombre', 'no substances added': 'Nada agregado.', 'no matches': 'Sin resultados', 'try a different name or category': 'Prueba con otro nombre',
    'already added — edit the dose below': 'Ya está agregado. Cambia la dosis abajo.', '✓ target hit — top up if you train this evening': '✓ Meta cumplida. Toma un poco más si entrenas en la tarde.', 'nothing logged today': 'Nada registrado hoy', 'tap for breakdown': 'Toca para ver el detalle',
    'race day 🏁': 'Día de la carrera 🏁', 'edit checklist': 'Editar lista', 'edit race day checklist': 'Editar lista del día de la carrera', 'today\'s breakdown': 'Detalle de hoy',
    'log tonight\'s habits': 'Marcar hábitos', 'connect google calendar to see upcoming events here and schedule new ones': 'Conecta Google Calendar para ver y crear eventos.', 'connect google calendar': 'Conectar Google Calendar', 'tomorrow': 'Mañana',
    '3 days': '3 días', '7 days': '7 días', 'no events in this range': 'Sin eventos en estos días.', '+ add event': '+ Añadir evento',
    'create event': 'Crear evento', 'no active plan': 'Sin plan activo', 'tap to start one via chat →': 'Toca para empezar uno →', 'plan my day': 'Planear mi día',
    'proposes today\'s training, meals, a work block, and tonight\'s wind-down around your real calendar. nothing is created until you confirm': 'Propone entreno, comidas y descanso alrededor de tu calendario. No se crea nada hasta que confirmes.', 'add your own activities': 'Añade tus actividades', 'activity, e.g. laundry': 'Actividad, ej. lavar ropa', 'any time': 'Cualquier hora',
    'afternoon': 'Tarde', 'before dinner': 'Antes de cenar', 'generate today\'s plan': 'Generar plan de hoy', 'generate tomorrow\'s plan': 'Generar plan de mañana',
    'create selected events': 'Crear los elegidos', 'no goals set for today — add one to get rolling': 'Sin metas hoy. Añade una para empezar.', 'total nutrition score': 'Nutrición', 'no data synced yet': 'Sin datos todavía',
    'to do list': 'Pendientes', 'goals': 'Metas', 'complete': 'listas', 'day streak': 'días de racha',
    'no goals yet': 'sin metas', 'no goals for today yet — add one below': 'Sin metas hoy. Añade una abajo.', 'push remaining to tomorrow': 'Pasar lo que falta a mañana', 'nothing planned for tomorrow yet': 'Nada planeado para mañana',
    'write tonight, locked until 3:00 am': 'Escríbelo hoy en la noche.', 'add an item…': 'Añadir…', 'event title': 'Título del evento', 'add a goal for today…': 'Añadir meta de hoy…',
    'add a goal for tomorrow…': 'Añadir meta de mañana…', 'polish': 'Pulir', '✨ polish': '✨ Pulir', 'this day has a flag': 'Este día tiene un aviso',
    'calendar': 'Calendario', 'all day': 'Todo el día', 'helmet': 'Casco', 'goggles': 'Goggles',
    'swim cap': 'Gorra de nado', 'transition shoes': 'Tenis de transición', 'running shoes': 'Tenis de correr', 'sunscreen': 'Bloqueador',
    'good luck today!': '¡Suerte hoy!', 'data source': 'Fuente', 'body weight (kg)': 'Peso (kg)', 'carbs 60-90min, moderate/hard (g/h)': 'Carbs 60–90 min, medio o fuerte (g/h)',
    'carbs 90-150min, moderate/hard (g/h)': 'Carbs 90–150 min, medio o fuerte (g/h)', 'sodium, low end (mg/h)': 'Sodio mínimo (mg/h)', 'sodium, high end (mg/h)': 'Sodio máximo (mg/h)', 'before, carbs low end (g)': 'Antes, carbs mínimo (g)',
    'before, carbs high end (g)': 'Antes, carbs máximo (g)', 'category weights must sum to 100': 'Los pesos de las categorías deben sumar 100.', 'cronometer diary data, synced into this dashboard': 'Tu diario de Cronometer dentro de Row.', 'auto sync': 'Sincronización automática',
    'sync now': 'Sincronizar ahora', 'not synced yet this session': 'Aún no se sincroniza en esta sesión.', 'last 7 days': 'Últimos 7 días', 'last 30 days': 'Últimos 30 días',
    '— or —': '— o —', 'manual import': 'Importar a mano', 'pulls straight from your cronometer account via the': 'Lee tu cuenta de Cronometer con', ', and': ', y',
    'set as env vars in vercel. the secret below is stored only in this browser\'s localstorage — never hardcode it in the page source': 'guardados en Vercel. La clave de abajo se queda solo en este navegador.', 'no server setup needed. on cronometer.com go to settings → export data → daily nutrition summary, download the csv, and drop it here': 'En cronometer.com ve a Settings → Export Data → Daily Nutrition Summary, baja el CSV y suéltalo aquí.', 'enter your dashboard secret first': 'Primero escribe la clave del dashboard.', 'dashboard secret': 'Clave del dashboard',
    'a multi-week goal tracked against your real logged data — body weight, strength, or activity distance. created and adjusted through the chat, never edited directly here': 'Tu meta de varias semanas, comparada con lo que registras.', 'couldn\'t load your plan': 'No pude cargar tu plan', 'check your connection and try again': 'Revisa tu conexión e intenta de nuevo.', 'retry': 'Reintentar',
    'no active plan yet': 'Aún no hay plan activo', 'start a plan via chat': 'Empezar un plan', 'review with chat': 'Revisar', 'couldn\'t refresh — showing your last loaded plan': 'No pude actualizar. Este es el último plan que cargué.',
    'previous plan — still active, not shown above': 'Plan anterior, todavía activo', 'mark completed': 'Marcar como completado', 'abandon': 'Abandonar', 'missed': 'No cumplida',
    'upcoming': 'Próxima', 'target': 'Meta', 'actual': 'Real', 'training not set up': 'Entreno sin configurar',
    'not logged yet': 'Sin registrar', 'no weekly plan yet': 'sin plan semanal', 'no data yet': 'sin datos', 'update available': 'Hay una versión nueva',
    'chart': 'Gráfica', 'activity': 'Actividad', 'event': 'Evento', 'time': 'Hora',
    'goal': 'Meta', 'dates': 'Fechas', 'reason': 'Motivo', 'ask about today': 'Preguntar sobre hoy',
    'ask the assistant about today': 'Preguntar al asistente', 'ask about your nutrition, workouts, recovery, or anything else tracked on this dashboard today': 'Pregunta por tu comida, entreno, recuperación o lo que registras aquí.', 'back to today': 'Regresar a hoy', 'no past conversations yet': 'Aún no hay conversaciones.'
  });

  Object.assign(D, {
    'daily — consistency matters more than timing': 'Diario: importa más ser constante que la hora', 'pre-workout — split doses to avoid tingles': 'Antes de entrenar. Dividida da menos hormigueo', '~30 min pre-workout for pump': '~30 min antes de entrenar', 'around workout window': 'Cerca del entreno',
    'post-workout or to hit daily target': 'Después de entrenar o para llegar a tu meta', 'before bed for slow overnight aminos': 'Antes de dormir, digestión lenta', 'with carbs for best uptake': 'Con carbs', 'cognitive variant — crosses bbb': 'Variante cognitiva',
    'split 3x daily — muscle preservation': 'Dividida en 3 al día', 'recovery — post-workout or before bed': 'Después de entrenar o antes de dormir', 'pairs with d3 — same meal': 'Con la D3, en la misma comida', 'methylcobalamin form preferred': 'Mejor como metilcobalamina',
    'all b vitamins — energy': 'Todas las vitaminas B', 'fat-soluble — with fat': 'Soluble en grasa: con algo de grasa', 'fat-soluble — with fatty meal': 'Soluble en grasa: con una comida con grasa', 'methylfolate preferred': 'Mejor como metilfolato',
    'hair, skin, nails': 'Pelo, piel y uñas', 'take with food': 'Con comida', 'with food': 'Con comida', 'also supports digestion': 'También ayuda a la digestión',
    'with food — not with calcium or iron': 'Con comida, no junto con calcio o hierro', 'empty stomach with vit c': 'En ayunas, con vitamina C', 'with food — not with iron': 'Con comida, no junto con hierro', 'thyroid + antioxidant': 'Tiroides y antioxidante',
    'thyroid support': 'Tiroides', 'with biggest fatty meal': 'Con tu comida con más grasa', 'more absorbable than fish oil': 'Alternativa al aceite de pescado', 'fast energy — start low': 'Energía rápida: empieza con poco',
    'plant omega-3 — with food': 'Omega-3 vegetal, con comida', 'stacks with caffeine 2:1': 'Se combina con cafeína 2:1', 'stack with l-theanine for cleaner focus': 'Se combina con L-teanina', 'adaptogen — energy and stress': 'Adaptógeno',
    'cognitive support — daily': 'Diario', 'with fat — long-term memory': 'Con algo de grasa', 'circulation and cognition': 'Circulación', 'choline — focus and learning': 'Colina',
    'cortisol regulation': 'En la noche', 'glutathione precursor — split doses': 'Dosis dividida', '30–60 min before bed — start low': '30–60 min antes de dormir: empieza con poco', 'body temp drop = better sleep onset': 'Antes de dormir',
    'from chamomile — before bed': 'De la manzanilla, antes de dormir', 'ksm-66 form — stress and cortisol': 'Forma KSM-66', 'serotonin precursor — sleep onset': 'Antes de dormir', 'calming — before bed': 'Antes de dormir',
    'sleep onset support': 'Antes de dormir', 'empty stomach or with food': 'En ayunas o con comida', 'pairs well with vitamin c': 'Con vitamina C', 'with black pepper + fat': 'Con pimienta negra y grasa',
    'with fat for absorption': 'Con grasa para absorberla', 'empty stomach for absorption': 'En ayunas', 'liposomal form for absorption': 'Forma liposomal', 'before meals — glucose support': 'Antes de comer',
    'silymarin — liver support': 'Silimarina', 'algae — protein and antioxidants': 'Alga con proteína', 'algae — detox support': 'Alga', 'adaptogen — energy and libido': 'Adaptógeno',
    'with vitamin c for synthesis': 'Con vitamina C', 'often paired with glucosamine': 'Suele ir con glucosamina', 'joint support': 'Articulaciones', 'skin and joint hydration': 'Piel y articulaciones',
    'energy and endurance': 'Energía y resistencia', 'calming adaptogen': 'Adaptógeno', 'antioxidant and immune': 'Antioxidante', 'creatine monohydrate': 'Creatina monohidratada',
    'creatine': 'Creatina', 'whey protein': 'Proteína whey', 'casein protein': 'Caseína', 'vitamin d3': 'Vitamina D3',
    'vitamin d': 'Vitamina D', 'vitamin c': 'Vitamina C', 'vitamin a': 'Vitamina A', 'vitamin e': 'Vitamina E',
    'vitamin k': 'Vitamina K', 'vitamin b12': 'Vitamina B12', 'vitamin k2 (mk-7)': 'Vitamina K2 (MK-7)', 'b-complex': 'Complejo B',
    'folate': 'Folato', 'biotin': 'Biotina', 'multivitamin': 'Multivitamínico', 'magnesium glycinate': 'Glicinato de magnesio',
    'magnesium citrate': 'Citrato de magnesio', 'magnesium l-threonate': 'L-treonato de magnesio', 'selenium': 'Selenio', 'omega-3 (fish oil)': 'Omega-3 (aceite de pescado)',
    'krill oil': 'Aceite de krill', 'mct oil': 'Aceite MCT', 'flaxseed oil': 'Aceite de linaza', 'melatonin': 'Melatonina',
    'glycine': 'Glicina', 'glutamine': 'Glutamina', 'valerian root': 'Valeriana', 'probiotics': 'Probióticos',
    'curcumin': 'Cúrcuma', 'milk thistle': 'Cardo mariano', 'spirulina': 'Espirulina', 'collagen peptides': 'Colágeno',
    'glucosamine': 'Glucosamina', 'hyaluronic acid': 'Ácido hialurónico', '1 serving': '1 porción', '1 cap': '1 cápsula',
    'create your first gym to start': 'Crea tu primer gimnasio para empezar.'
  });
  // ---- frases armadas con números o nombres ----
  function n1(n, a, b) { return n + ' ' + (n === '1' ? a : b); }
  P.push(
    [/^(\d+) slices?$/i, function (m) { return n1(m[1], 'parte', 'partes'); }],
    [/^(\d+) events?$/i, function (m) { return n1(m[1], 'movimiento', 'movimientos'); }],
    [/^(\d+) items?$/i, function (m) { return n1(m[1], 'artículo', 'artículos'); }],
    [/^(Bank|Stocks|Crypto|Other|Subs|Banco|Inversiones|Cripto|Otros|Suscripciones\/año) · (add|edit|delete|deduct|auto-deduct|remove|undo)$/i, function (m) { return tr(m[1]) + ' · ' + { add: 'alta', edit: 'cambio', 'delete': 'baja', remove: 'baja', deduct: 'descuento', 'auto-deduct': 'descuento automático', undo: 'deshecho' }[m[2].toLowerCase()]; }],
    [/^bank: (.+)$/i, function (m) { return ('bank: ' + m[1]).replace(/\bbank:/i, 'Banco:').replace(/\bstocks:/i, 'Inversiones:').replace(/\bcrypto:/i, 'Cripto:').replace(/\bother:/i, 'Otros:'); }],
    [/^(stocks|crypto|other): (.+)$/i, function (m) { return m[0].replace(/\bstocks:/i, 'Inversiones:').replace(/\bcrypto:/i, 'Cripto:').replace(/\bother:/i, 'Otros:'); }],
    [/^~?(.+) per year$/i, function (m) { return '~' + m[1].replace(/^~/, '') + ' al año'; }],
    [/^([\d.,]+%|—) of NW$/i, function (m) { return m[1] + ' del patrimonio'; }],
    [/^from · (.+)$/i, function (m) { return 'de ' + tr(m[1]); }],
    [/^Deducted from (.+)$/i, function (m) { return 'Descontado de ' + m[1]; }],
    [/^billed (.+?)(?: \/ (\w+))?$/i, function (m) { return 'cobran ' + m[1] + (m[2] ? ' ' + ({ yearly: 'al año', weekly: 'a la semana', monthly: 'al mes' }[m[2].toLowerCase()] || '/ ' + m[2]) : ''); }],
    [/^(.+) available$/i, function (m) { return m[1] + ' disponibles'; }],
    [/^(.+) · not enough$/i, function (m) { return m[1] + ' · no alcanza'; }],
    [/^(.+) · added (.+)$/i, function (m) { return m[1] + ' · agregado ' + m[2]; }],
    [/^Your wishlist is ([\d.,]+%) of your (.+) net worth$/i, function (m) { return 'Tus deseos son el ' + m[1] + ' de tu patrimonio (' + m[2] + ')'; }],
    [/^in (\d+)d$/i, function (m) { return 'en ' + m[1] + ' d'; }],
    [/^(\d+)d late$/i, function (m) { return m[1] + ' d tarde'; }],
    [/^(\d+) entr(?:y|ies) · last (\d+) days$/i, function (m) { return n1(m[1], 'registro', 'registros') + ' · últimos ' + m[2] + ' días'; }],
    [/^last (\d+)d$/i, function (m) { return 'últimos ' + m[1] + ' d'; }],
    [/^(.+) · last 7d$/i, function (m) { return m[1] + ' · últimos 7 d'; }],
    [/^(.+) — strength holding, fat dropping\.$/i, function (m) { return m[1] + ': mantienes fuerza y bajas grasa.'; }],
    [/^(.+) — strength slipping\. You may be losing muscle\.$/i, function (m) { return m[1] + ': la fuerza baja, quizá pierdes músculo.'; }],
    [/^(~.+) muscle · (~.+) fat · strength (.+) · ([\d.]+) sessions\/wk(.*)$/i, function (m) { return m[1] + ' músculo · ' + m[2] + ' grasa · fuerza ' + m[3] + ' · ' + m[4] + ' sesiones/sem' + (/no lift data/.test(m[5]) ? ' (sin datos de pesas)' : m[5]); }],
    [/^(\d+) reps — strong\. Push for (\d+) next time\.$/i, function (m) { return m[1] + ' reps, fuerte. Busca ' + m[2] + ' la próxima.'; }],
    [/^(\d+) reps\. Push for (\d+) next session\.$/i, function (m) { return m[1] + ' reps. Busca ' + m[2] + ' la próxima.'; }],
    [/^(\d+) reps fell short\. Repeat until you hit (.+)\.$/i, function (m) { return m[1] + ' reps, te faltó. Repite hasta llegar a ' + m[2] + '.'; }],
    [/^Stuck at (.+) for (\d+) sessions\. Drop 10%, reset, build back cleaner\.$/i, function (m) { return 'Estancado en ' + m[1] + ' por ' + m[2] + ' sesiones. Baja 10 % y vuelve a subir con buena técnica.'; }],
    [/^You hit (\d+) reps — time to add (.+)\. Expect (.+) next session\.$/i, function (m) { return 'Hiciste ' + m[1] + ' reps: sube ' + m[2] + '. Espera ' + m[3] + ' la próxima.'; }],
    [/^(\d+) reps in target\. Stay at (.+), push for (\d+)\.$/i, function (m) { return m[1] + ' reps, en rango. Quédate en ' + m[2] + ' y busca ' + m[3] + '.'; }],
    [/^(\d+) reps short of (.+)\. Repeat (.+) until you hit (.+) clean\.$/i, function (m) { return m[1] + ' reps, abajo de ' + m[2] + '. Repite ' + m[3] + ' hasta llegar a ' + m[4] + ' limpias.'; }],
    [/^Aim for (.+) clean reps\. Once you hit (.+), push for more\.$/i, function (m) { return 'Busca ' + m[1] + ' reps limpias. Cuando llegues a ' + m[2] + ', sube.'; }],
    [/^(PUSH|PULL|LEGS|EXPLOSIVE|FULL BODY) DAY$/i, function (m) { return 'Hoy: ' + m[1].toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }],
    [/^Delete "([\s\S]*)"\?( .*)?$/i, function (m) { return '¿Eliminar "' + m[1] + '"?' + (m[2] ? ({ " this can't be undone.": ' No se puede deshacer.', ' this does not delete any sets you already logged.': ' Los sets que ya registraste no se borran.' }[m[2].toLowerCase()] || (/invisible until/.test(m[2]) ? ' Sus ejercicios no se verán hasta que los reasignes.' : /keep their history/.test(m[2]) ? ' Lo ya registrado se conserva.' : m[2])) : ''); }],
    [/^(?:Couldn't|Could not) (save|delete)[^:]*: ([\s\S]*)$/i, function (m) { return 'No se pudo ' + (m[1].toLowerCase() === 'save' ? 'guardar' : 'eliminar') + ': ' + tr(m[2]); }],
    [/^(Import|Scan|Sync) failed:? ?([\s\S]*)$/i, function (m) { return 'No se pudo ' + { 'import': 'importar', scan: 'escanear', sync: 'sincronizar' }[m[1].toLowerCase()] + (m[2] ? ': ' + m[2] : ''); }],
    [/^(\d+) \/ (\d+) taken (.+)$/i, function (m) { return m[1] + ' / ' + m[2] + ' tomados · ' + tr(m[3]); }],
    [/^(.+) — running low, reorder soon$/i, function (m) { return m[1] + ': se está acabando'; }],
    [/^(\d+)% this week$/i, function (m) { return m[1] + '% esta semana'; }],
    [/^(.+) awake time left$/i, function (m) { return 'Quedan ' + m[1] + ' despierto'; }],
    [/^(\d+) days until your race$/i, function (m) { return 'Faltan ' + m[1] + ' días para tu carrera'; }],
    [/^Synced (\d+) day\(s\) at (.+)\.$/i, function (m) { return n1(m[1], 'día sincronizado', 'días sincronizados') + ' a las ' + m[2] + '.'; }],
    [/^Imported (\d+) day\(s\) from (.+)\.$/i, function (m) { return n1(m[1], 'día importado', 'días importados') + ' de ' + m[2] + '.'; }],
    [/^⚠ (\w+) has no recommendable activity type — ignored at runtime$/i, function (m) { return '⚠ ' + (DISC[m[1].toLowerCase()] || m[1]) + ' no tiene un tipo de actividad: se omite'; }],
    [/^(\d+)mg · (.+)$/i, function (m) { return m[1] + ' mg · ' + tr(m[2]); }],
    [/^([\d.,]+ ?\w+) · (Water-soluble.*|Fat-soluble.*|30.60 min before bed.*)$/i, function (m) { return m[1] + ' · ' + tr(m[2]); }],
    [/^(Friday|Monday|Tuesday|Wednesday|Thursday|Saturday|Sunday) · (\w+) (\d+)$/i, function (m) { return m[3] + ' · ' + m[2].toLowerCase(); }]
  );


  // ---- avisos armados por partes (replanear la semana, duplicados) ----
  var DAY3 = { mon: 'lun', tue: 'mar', wed: 'mié', thu: 'jue', fri: 'vie', sat: 'sáb', sun: 'dom' };
  var BAG_ON = /^(Could not fit this week:|Can't fit this week:|Moved:|Skipped:|Strength is currently|Running is currently|Swim |Strength: 1 of|Deload week|Your weekly rhythm has|No time left today|Looks like you already|Today is |Padel today|WHOOP needs|Available this week:|Built directly from|Could not (?:generate|re-plan|get a|import|create|update|replace)|Response was not)|\(missed (?:mon|tue|wed|thu|fri|sat|sun)|could not be rescheduled|could not fit this week| moved to |\(moved from|every remaining day already|too small to schedule|behind this week|skipped: weekly strength/i;
  var BAG = [
    [/Looks like you already logged this from WHOOP \(([^)]*)\)\./i, 'Parece que ya lo registraste desde WHOOP ($1).'],
    [/OK — Merge into the imported one \([^)]*\)/i, 'Aceptar: unir los dos (tu distancia y notas, con el pulso y la duración de WHOOP).'],
    [/Cancel — Add anyway \([^)]*\)/i, 'Cancelar: dejar los dos separados.'],
    [/Looks like you already logged this \(/i, 'Parece que ya lo registraste ('],
    [/Could not fit this week:|Can't fit this week:/gi, 'No cupo esta semana:'], [/^Moved:/i, 'Movido:'], [/^Skipped:/i, 'Omitido:'],
    [/Strength is currently restricted —/gi, 'La fuerza está restringida:'], [/Running is currently restricted —/gi, 'Correr está restringido:'],
    [/could not be rescheduled — (running|swim) isn't allowed on any remaining day this week per your availability template/gi, 'no se pudo mover: ningún día que queda lo permite'],
    [/could not be rescheduled/gi, 'no se pudo mover'],
    [/could not fit this week — no day left both allows strength and has room/gi, 'no cupo: no queda un día con espacio para fuerza'],
    [/could not fit this week's remaining days\/budget/gi, 'no cupo en los días que quedan'], [/could not fit this week|can't fit this week/gi, 'no cupo esta semana'],
    [/— every remaining day already has a run/gi, '— los días que quedan ya tienen carrera'], [/— every remaining day already has a swim/gi, '— los días que quedan ya tienen nado'],
    [/too small to schedule on its own/gi, 'es muy poco para una sesión aparte'], [/km of run/gi, ' km de carrera'],
    [/size unknown, check your weekly rhythm/gi, 'sin tamaño definido: revisa tu ritmo semanal'],
    [/Deload week — shortfall reported, not made up:/gi, 'Semana de descarga, no se repone. Falta:'], [/(\d\S*(?: sessions?)?) behind this week/gi, 'faltan $1 esta semana'], [/ behind\./gi, '.'],
    [/skipped: weekly strength target covered/gi, 'omitido: ya cumpliste la fuerza de la semana'],
    [/Strength: 1 of (\d+) missed day-types can fit today;/i, 'Fuerza: hoy cabe 1 de $1 que faltaron;'],
    [/Your weekly rhythm has (\d+) (\w+) sessions? set, more than this week's plan target of (\d+) — the extra \d+ (?:is|are) not counted as missed if skipped/gi, function (_, n, d, t) { return 'Tu ritmo semanal tiene ' + n + ' de ' + (DISC[d] || d).toLowerCase() + ' y el plan pide ' + t + ': si no haces lo extra, no cuenta como falta'; }],
    [/No time left today after higher-priority catch-up/gi, 'Hoy ya no queda tiempo'],
    [/Today is ([^—]+) — /i, 'Hoy toca $1: '], [/Recovery (\d+%) \((\w+)\) → /i, function (_, p, c) { return 'recuperación ' + p + ' (' + ({ green: 'verde', yellow: 'amarillo', red: 'rojo' }[c.toLowerCase()] || c) + ') → '; }], [/\btry "/i, 'prueba "'], [/ · drop 1 set per exercise/i, ' · quita 1 set por ejercicio'], [/\(\+(\d+) more\)/i, '(+$1 más)'],
    [/Padel today/i, 'Pádel hoy'], [/WHOOP needs reconnecting.*/i, 'Hay que reconectar WHOOP en Recuperación.'],
    [/Available this week: (.+) across (\d+) days?/i, 'Disponible esta semana: $1 en $2 días'],
    [/Built directly from your active plan's targets.*/i, 'Sale directo de las metas de tu plan, sin IA.'], [/Built directly from your active plan — the AI description step failed: ?/i, 'Sale directo de tu plan; falló la descripción con IA: '],
    [/Could not generate objectives:/i, 'No se pudieron generar los objetivos:'], [/Could not re-plan the rest of the week:/i, 'No se pudo replanear la semana:'], [/Could not get a recommendation:/i, 'No hay recomendación:'],
    [/Could not (import|create|update|replace)([^:]*)/i, function (_, v) { return 'No se pudo ' + { 'import': 'importar', create: 'crear', update: 'actualizar', replace: 'reemplazar' }[v.toLowerCase()]; }],
    [/Response was not valid JSON:.*/i, 'el servidor respondió algo que no se entiende'], [/\(no error detail in response body\)/i, 'sin detalle'],
    [/\(missed (mon|tue|wed|thu|fri|sat|sun)\)/gi, function (_, d) { return '(del ' + DAY3[d.toLowerCase()] + ')'; }], [/\(moved from (\w{3}) to (\w{3})\)/gi, function (_, x, y) { return '(del ' + (DAY3[x.toLowerCase()] || x) + ' al ' + (DAY3[y.toLowerCase()] || y) + ')'; }], [/\(from (\w{3})\)/gi, function (_, x) { return '(del ' + (DAY3[x.toLowerCase()] || x) + ')'; }],
    [/ -> (mon|tue|wed|thu|fri|sat|sun)\b/gi, function (_, d) { return ' → ' + DAY3[d.toLowerCase()]; }],
    [/ moved to ((?:(?:mon|tue|wed|thu|fri|sat|sun)\/?)+)/gi, function (_, d) { return ' pasa a ' + d.split('/').map(function (x) { return DAY3[x.toLowerCase()] || x; }).join('/'); }],
    [/\bSwim (easy|technique|interval|long|session)?/g, function (_, k) { return 'Nado' + (k && k !== 'session' ? ' ' + (KIND[k] || k).toLowerCase() : ''); }], [/\b(\d+) sessions?\b/gi, function (_, n) { return n + (n === '1' ? ' sesión' : ' sesiones'); }]
  ];
  function bag(c) {
    c = c.replace(/[’‘]/g, "'");
    BAG.forEach(function (r) { c = c.replace(r[0], r[1]); });
    return c;
  }
  P.push(
    [/^TODAY · (.+)$/i, function (m) { return 'HOY · ' + m[1]; }],
    [/^\+ Add exercise to (.+)$/i, function (m) { return '+ Añadir ejercicio a ' + m[1]; }],
    [/^Remove "([\s\S]*)"\? Exercises tagged/i, function (m) { return '¿Quitar "' + m[1] + '"? Sus ejercicios no se verán hasta que los reasignes.'; }],
    [/^Remove "([\s\S]*)"\?/i, function (m) { return '¿Quitar "' + m[1] + '"?'; }],
    [/^([\d.]+) km this week$/i, function (m) { return m[1] + ' km esta semana'; }],
    [/^Aim for (.+) reps\. Once logged, the coach will start prescribing\.$/i, function (m) { return 'Busca ' + m[1] + ' reps. Con el primer registro te digo cuánto sigue.'; }],
    [/^(Mark|Abandon) this plan\?$/i, function (m) { return m[1].toLowerCase() === 'mark' ? '¿Marcar este plan como completado?' : '¿Abandonar este plan?'; }],
    [/^Race day was (.+)$/i, function (m) { return 'La carrera fue el ' + m[1]; }],
    [/^Week (\d+) of your plan just started.*$/i, function (m) { return 'Empezó la semana ' + m[1] + ' de tu plan.'; }],
    [/^Drank an? (.+)$/i, function (m) { return 'Tomé: ' + tr(m[1]).toLowerCase(); }]
  );
  Object.assign(D, {
    'could not update the weekly rhythm': 'No se pudo actualizar el ritmo semanal', 'weekly rhythm updated': 'Ritmo semanal actualizado',
    'nothing to rebalance yet this week': 'Esta semana no hay nada que mover.', 'could not check your calendar or availability': 'No pude revisar tu calendario.',
    'no checkpoint for this week': 'Esta semana no tiene meta en el plan.', 'no active long-term plan to rebalance against': 'No hay un plan largo activo.',
    "generate this week's objectives above first, then re-plan the rest of the week": 'Primero genera los objetivos de la semana.', 'tap refresh to generate session details': 'Toca actualizar para ver el detalle.',
    'extra — plan target already met this week': 'extra: ya cumpliste la semana', "today's rhythm": 'lo de siempre hoy',
    'mark this plan as completed': '¿Marcar este plan como completado?', 'mark this plan as completed?': '¿Marcar este plan como completado?', 'abandon this plan? you can always start a new one': '¿Abandonar este plan? Puedes empezar otro cuando quieras.',
    "couldn't save race date — try again": 'No se pudo guardar la fecha. Intenta de nuevo.', 'enter a date between today and ~3 years out': 'Escribe una fecha entre hoy y 3 años.', 'race day! 🏁': '¡Día de la carrera! 🏁', '1 day until your race': 'Falta 1 día para tu carrera',
    'hide checkpoints': 'Ocultar metas', 'show checkpoints (read-only)': 'Ver metas semanales', 'nothing to update — every remaining change was already edited by you': 'Nada que actualizar.', 'could not save — try again': 'No se pudo guardar. Intenta de nuevo.', "chat isn't available on this device/page right now": 'El chat está apagado.',
    'first bike (stationary ok)': 'Primera bici (puede ser fija)', 'one 1500m continuous swim, first brick': '1500 m continuos de nado y primer brick', 'long run (see next weeks)': 'Carrera larga', 'race week — easy sessions only': 'Semana de carrera: solo sesiones fáciles',
    'no reply': 'sin respuesta', 'recovery': 'Recuperación'
  });

  function tr(s) {
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
    if (!core || !/[A-Za-z]{2}/.test(core)) return s;
    var key = core.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/\.$/, ''), out = Object.prototype.hasOwnProperty.call(D, key) ? D[key] : null, i, r;
    if (out == null) { for (i = 0; i < P.length && out == null; i++) { r = core.match(P[i][0]); if (r) out = P[i][1](r); } }
    if (out == null) { for (i = 0; i < LONG.length; i++) { if (LONG[i][0].test(core)) { out = LONG[i][1]; break; } } }
    if (out == null && BAG_ON.test(core.replace(/[’‘]/g, "'"))) { out = bag(core); if (out === core) out = null; }
    if (out == null) return s;
    if (core === core.toUpperCase() && /[A-Z]{3}/.test(core)) out = out.toUpperCase();
    return m[1] + out + m[3];
  }
  window.rowEs = tr;
  // Avisos del navegador y fechas sin idioma fijo: también en español.
  ['alert', 'confirm', 'prompt'].forEach(function (k) {
    var f = window[k]; if (typeof f !== 'function') return;
    window[k] = function (msg) { var a = [].slice.call(arguments); if (typeof msg === 'string') a[0] = tr(msg); return f.apply(window, a); };
  });
  ['toLocaleDateString', 'toLocaleTimeString'].forEach(function (k) {
    var f = Date.prototype[k];
    Date.prototype[k] = function (loc, o) { return f.call(this, loc === undefined || (Array.isArray(loc) && !loc.length) ? 'es-MX' : loc, o); };
  });
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1, CODE: 1 };
  var busy = false;
  function node(n) {
    if (n.nodeType === 3) { var t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; return; }
    if (n.nodeType !== 1 || n.hasAttribute('data-no-es')) return;
    ['placeholder', 'title', 'aria-label'].forEach(function (a) { if (n.hasAttribute(a)) { var v = n.getAttribute(a), t = tr(v); if (t !== v) n.setAttribute(a, t); } });
    if (SKIP[n.tagName]) return;
    for (var c = n.firstChild; c; c = c.nextSibling) node(c);
  }
  function run(root) { busy = true; try { node(root); } finally { busy = false; } }
  function init() {
    run(document.body);
    var t = tr(document.title); if (t !== document.title) document.title = t;
    new MutationObserver(function (ms) {
      if (busy) return; busy = true;
      try {
        ms.forEach(function (m) {
          if (m.type === 'characterData') { var v = tr(m.target.nodeValue); if (v !== m.target.nodeValue) m.target.nodeValue = v; }
          else if (m.type === 'attributes') { var el = m.target, a = m.attributeName, val = el.getAttribute(a), tv = tr(val); if (tv !== val) el.setAttribute(a, tv); }
          else m.addedNodes.forEach(function (n) { node(n); });
        });
      } finally { busy = false; }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
