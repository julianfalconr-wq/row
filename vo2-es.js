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
    [/^Sets the wake\/sleep window/, 'Define la ventana de despertar y dormir del anillo de "tiempo despierto" en Hoy. No afecta la Puntuación de hoy, Hábitos, Entreno, Cronometer, Calendario ni el Daily Stack: esos usan la hora de "El día termina a las" de arriba.'],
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
    'daily stack': 'Daily Stack', 'sums to 100': 'Suma 100', 'habits & points': 'Hábitos y puntos', 'manage habits →': 'Administrar hábitos →',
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
  function tr(s) {
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
    if (!core || !/[A-Za-z]{2}/.test(core)) return s;
    var key = core.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/\.$/, ''), out = Object.prototype.hasOwnProperty.call(D, key) ? D[key] : null, i, r;
    if (out == null) { for (i = 0; i < P.length && out == null; i++) { r = core.match(P[i][0]); if (r) out = P[i][1](r); } }
    if (out == null) { for (i = 0; i < LONG.length; i++) { if (LONG[i][0].test(core)) { out = LONG[i][1]; break; } } }
    if (out == null) return s;
    if (core === core.toUpperCase() && /[A-Z]{3}/.test(core)) out = out.toUpperCase();
    return m[1] + out + m[3];
  }
  window.rowEs = tr;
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
