# Admisión Inteligente 360°

Dashboard React y Vite del Hackatón Big Data ASE245.

## Probar la conexión

Deja Spring Boot activo en el puerto 8080 y comprueba que Gold devuelve filas.

~~~powershell
Invoke-RestMethod 'http://127.0.0.1:8080/api/gold/COBERTURA_VACANTES_PERIODO'
~~~

En PowerShell, abre la raíz de este repositorio. Ajusta `GOLD_DIR` a la carpeta Gold generada por el job de transformación.

~~~powershell
$env:GOLD_DIR = 'C:\ruta\ASE245_07_NayeliHerrera_Hackaton\runtime\jobs\transformacion-01\gold'
Test-Path (Join-Path $env:GOLD_DIR 'ingreso_escuela_modalidad.csv')
npm.cmd ci
npm.cmd run dev
~~~

`Test-Path` debe devolver `True`. Abre [el dashboard](http://127.0.0.1:5174/). Vite combina la cobertura de Spring Boot con el CSV de detalle para los filtros de periodo y modalidad.

~~~powershell
$d = Invoke-RestMethod 'http://127.0.0.1:5174/api/dashboard'
$d.source
$d.detail.Count
$d.coverage.Count
~~~

Con el lote asignado se espera `local`, 911 filas de detalle y 2 periodos. Si Spring Boot usa otro puerto, configura `BACKEND_URL` antes de iniciar Vite.
