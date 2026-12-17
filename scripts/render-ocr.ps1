param([string]$Pdf, [string]$OutDir, [int]$From = 1, [int]$To = 0, [int]$Width = 1240, [switch]$NoImages)
# Renders each PDF page with Windows.Data.Pdf and reads it with Windows.Media.Ocr (ar-SA).
# Writes pages/NNNN.png and ocr/NNNN.json (lines with words and their boxes, in image pixels).
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asAction = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' })[0]
function Await($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait() | Out-Null; $task.Result }
function AwaitAction($op) { $asAction.Invoke($null, @($op)).Wait() | Out-Null }
[void][Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
[void][Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
[void][Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime]
[void][Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
[void][Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]
[void][Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]

$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path $Pdf).Path)) ([Windows.Storage.StorageFile])
$doc = Await ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
$count = [int]$doc.PageCount
if ($To -le 0 -or $To -gt $count) { $To = $count }
$lang = [Windows.Globalization.Language]::new('ar-SA')
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang)
New-Item -ItemType Directory -Force (Join-Path $OutDir 'pages'), (Join-Path $OutDir 'ocr') | Out-Null
Write-Output "pages=$count"
for ($i = $From; $i -le $To; $i++) {
  $page = $doc.GetPage($i - 1)
  $opts = New-Object Windows.Data.Pdf.PdfPageRenderOptions
  $opts.DestinationWidth = $Width
  $opts.DestinationHeight = [uint32][math]::Round($Width * $page.Size.Height / $page.Size.Width)
  $opts.BitmapEncoderId = [Windows.Graphics.Imaging.BitmapEncoder]::PngEncoderId
  $stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
  AwaitAction ($page.RenderToStreamAsync($stream, $opts))
  $name = '{0:D4}' -f $i
  if (-not $NoImages) {
    $stream.Seek(0)
    $net = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream.GetInputStreamAt(0))
    $fs = [System.IO.File]::Create((Join-Path $OutDir "pages/$name.png")); $net.CopyTo($fs); $fs.Close()
  }
  $stream.Seek(0)
  $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bmp = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $res = Await ($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
  $lines = @()
  foreach ($l in $res.Lines) {
    $words = @(); foreach ($w in $l.Words) { $r = $w.BoundingRect; $words += , @($w.Text, [int]$r.X, [int]$r.Y, [int]$r.Width, [int]$r.Height) }
    $lines += , @{ t = $l.Text; w = $words }
  }
  @{ page = $i; w = $Width; h = [int]$opts.DestinationHeight; lines = $lines } | ConvertTo-Json -Depth 6 -Compress | Out-File -Encoding utf8 (Join-Path $OutDir "ocr/$name.json")
  $page.Dispose()
  if ($i % 25 -eq 0) { Write-Output "done $i" }
}
Write-Output "finished $From-$To"
