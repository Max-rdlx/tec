# Simple HTTP Server in PowerShell
$port = 8000
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "Server running on http://localhost:$port"

while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response
    
    $path = $request.Url.LocalPath
    if ($path -eq "/") { $path = "/index.html" }
    
    $filePath = "$(Get-Location)" + $path.Replace("/", "\")
    
    if (Test-Path $filePath -PathType Leaf) {
        $response.StatusCode = 200
        [byte[]]$buffer = [System.IO.File]::ReadAllBytes($filePath)
        $response.ContentLength64 = $buffer.Length
        
        if ($filePath -like "*.html") { $response.ContentType = "text/html" }
        elseif ($filePath -like "*.css") { $response.ContentType = "text/css" }
        elseif ($filePath -like "*.js") { $response.ContentType = "text/javascript" }
        elseif ($filePath -like "*.svg") { $response.ContentType = "image/svg+xml" }
        elseif ($filePath -like "*.json") { $response.ContentType = "application/json" }
        
        $response.OutputStream.Write($buffer, 0, $buffer.Length)
    } else {
        $response.StatusCode = 404
    }
    
    $response.OutputStream.Close()
}
$listener.Stop()
