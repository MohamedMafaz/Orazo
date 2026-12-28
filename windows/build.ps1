param([string]$WebViewDir, [string]$Downloads="$env:USERPROFILE\Downloads", [switch]$UIOnly)
$ErrorActionPreference="Stop"
Set-Location "$PSScriptRoot\.."
$dest=New-Item -ItemType Directory -Force build\windows
$ui=New-Item -ItemType Directory -Force build\windows\ui
if(!$UIOnly){
function Install-SpeechPackage($name,$hash,$folder,$depth){
    $file=Join-Path $Downloads "$name.2.0.4.nupkg"
    if(!(Test-Path $file)){
        $file="$PWD\build\$name.2.0.4.nupkg"
        if(!(Test-Path $file)){Invoke-WebRequest -UseBasicParsing "https://www.nuget.org/api/v2/package/$name/2.0.4" -OutFile $file}
    }
    if((Get-FileHash $file).Hash -ne $hash){throw "Package checksum mismatch for $name"}
    tar.exe -xf $file -C $dest --strip-components $depth "$folder/*.dll"
    if($LASTEXITCODE){throw "Could not unpack $name"}
}
Install-SpeechPackage 'org.k2fsa.sherpa.onnx' '899D99B2D6DAC47490771872C9317238077FD2A931B2DF705D82620EE820687D' 'lib/net45' 2
Install-SpeechPackage 'org.k2fsa.sherpa.onnx.runtime.win-x64' '0BE6EC94FF038281433A58A7F88D28F44EFD33F6B2E7D72D2200E02DF3F7D40D' 'runtimes/win-x64/native' 3
# Reuse the verified offline files on subsequent builds.
$modelDir=Join-Path $dest 'sherpa-onnx-whisper-base.en'
$hashes=@{
    'base.en-encoder.int8.onnx'='EF6B936F4C9B1D90A3B68634B60C4ED8576B26172B33C2535EC0E933C9EDB823'
    'base.en-decoder.int8.onnx'='F7162AD6DB2DBEF16CFAEAA7F945B9D7DD9C1B8D472F6ACA82F2273D185E4D41'
    'base.en-tokens.txt'='306CD27F03C1A714ECA7108E03D66B7DC042ABE8C258B44C199A7ED9838DD930'
}
if(!(Test-Path "$modelDir\base.en-decoder.int8.onnx") -and
   @($hashes.Keys | Where-Object {!(Test-Path (Join-Path $Downloads $_))}).Count -eq 0){
    foreach($name in $hashes.Keys){
        if((Get-FileHash (Join-Path $Downloads $name)).Hash -ne $hashes[$name]){throw "Invalid model file $name"}
    }
    New-Item -ItemType Directory -Force $modelDir | Out-Null
    foreach($name in $hashes.Keys){Copy-Item (Join-Path $Downloads $name) $modelDir -Force}
}
# Optional Small English upgrade. Both English models use the same token list.
$smallDir=Join-Path $dest 'sherpa-onnx-whisper-small.en'
$smallHashes=@{
    'small.en-encoder.int8.onnx'='8BDAC288F369AA94EE2194059238C465ED82EA9D47EE8FA4A8C0A891873E462F'
    'small.en-decoder.int8.onnx'='710CCF890E10F3FAA15F51EC346081A2723C9F3ADB6E4DA81C6573A5A6F877FB'
    'small.en-tokens.txt'=$hashes['base.en-tokens.txt']
}
$smallSources=@{}
foreach($name in $smallHashes.Keys){
    $source=Join-Path $Downloads $name
    if($name -eq 'small.en-tokens.txt' -and !(Test-Path $source)){
        $source=Join-Path $modelDir 'base.en-tokens.txt'
    }
    if(Test-Path -LiteralPath $source){$smallSources[$name]=$source}
}
if($smallSources.Count -eq $smallHashes.Count){
    foreach($name in $smallHashes.Keys){
        $target=Join-Path $smallDir $name
        if((Test-Path $target) -and (Get-FileHash $target).Hash -eq $smallHashes[$name]){continue}
        if((Get-FileHash -LiteralPath $smallSources[$name]).Hash -ne $smallHashes[$name]){throw "Invalid model file $name"}
        New-Item -ItemType Directory -Force $smallDir | Out-Null
        Copy-Item -LiteralPath $smallSources[$name] -Destination $target -Force
    }
}
if(!$WebViewDir){
    $WebViewDir=Get-Item 'C:\Program Files\Microsoft Visual Studio\*\*\Common7\IDE\CommonExtensions\Microsoft\ModelBuilder' -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
}
function Expand-Dependency($name,$url,$digest,$target){
    $file=Join-Path $Downloads $name
    if(!(Test-Path $file)){
        $file=Join-Path "$PWD\build" $name
        if(!(Test-Path $file)){Invoke-WebRequest -UseBasicParsing $url -OutFile $file}
    }
    if((Get-FileHash $file).Hash -ne $digest){throw "Invalid checksum for $name"}
    Expand-Archive -LiteralPath $file -DestinationPath $target -Force
}
if(!(Test-Path "$dest\libvosk.dll")){
    $wheel="vosk-0.3.45-py3-none-win_amd64.whl"
    $file=Join-Path $Downloads $wheel
    if(!(Test-Path $file)){
        $file="$PWD\build\vosk.zip"
        Invoke-WebRequest -UseBasicParsing "https://files.pythonhosted.org/packages/c0/4c/deb0861f7da9696f8a255f1731bb73e9412cca29c4b3888a3fcb2a930a59/$wheel" -OutFile $file
    }
    if((Get-FileHash $file).Hash -ne '6994DDC68556C7E5730C3B6F6BAD13320E3519B13CE3ED2AA25A86724E7C10AC'){throw 'Windows runtime checksum mismatch'}
    tar.exe -xf $file -C $dest --strip-components 1 'vosk/*.dll'
    if($LASTEXITCODE){throw 'Cannot unpack speech runtime'}
}
if(!(Test-Path "$dest\vosk-model-small-en-us-0.15\am\final.mdl")){
    Expand-Dependency "vosk-model-small-en-us-0.15.zip" "https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip" "30F26242C4EB449F948E42CB302DD7A686CB29A3423A8367F99FF41780942498" $dest
}
if(!$WebViewDir -and !(Test-Path "$dest\Microsoft.Web.WebView2.Core.dll")){
    $nuget="$PWD\build\webview"
    Invoke-WebRequest -UseBasicParsing 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg' -OutFile "$PWD\build\webview.zip"
    Expand-Archive "$PWD\build\webview.zip" -DestinationPath $nuget -Force
    $WebViewDir="$nuget\lib\net462"
    Copy-Item "$nuget\runtimes\win-x64\native\WebView2Loader.dll" $dest
}
if($WebViewDir){
    Copy-Item "$WebViewDir\Microsoft.Web.WebView2.Core.dll","$WebViewDir\Microsoft.Web.WebView2.WinForms.dll" $dest -Force
    if(Test-Path "$WebViewDir\runtimes\win-x64\native\WebView2Loader.dll"){Copy-Item "$WebViewDir\runtimes\win-x64\native\WebView2Loader.dll" $dest -Force}
}
}
Copy-Item app\dist\*.js,windows\live.js,windows\dictation.js,windows\pcm.js,windows\microphone.js,windows\board.js,windows\controls.css,windows\visuals.js,windows\icons.js,windows\brands.js,windows\Lucide-LICENSE.txt,windows\Brands-LICENSE.md $ui -Force

Copy-Item windows\sample.wav "$ui\luna-edit-talk.wav" -Force
Copy-Item windows\photos.js,windows\albums.js,windows\posters.js,windows\posters.css,windows\icon-styles.css,windows\scenes.js,windows\scenes.css $ui -Force
$html=Get-Content app\dist\index.html -Raw -Encoding UTF8
$panel=Get-Content windows\controls.html -Raw -Encoding UTF8
$html=$html.Replace('</body>',"$panel</body>").Replace('<head>','<head><link rel="icon" href="data:,">')
[IO.File]::WriteAllText("$ui\index.html",$html,[Text.UTF8Encoding]::new($false))
if($UIOnly){return}
$fx="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
Copy-Item app\src-tauri\icons\icon.ico "$dest\Orazo.ico" -Force
& "$fx\csc.exe" /nologo /optimize+ /win32icon:app\src-tauri\icons\icon.ico /target:winexe /platform:x64 /out:build\windows\Orazo.exe /r:System.Web.Extensions.dll /r:System.Net.Http.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:build\windows\Microsoft.Web.WebView2.Core.dll /r:build\windows\Microsoft.Web.WebView2.WinForms.dll /r:build\windows\sherpa-onnx.dll windows\Orazo.cs windows\Speech.cs windows\Whisper.cs
if($LASTEXITCODE){throw 'Orazo compilation failed'}
Write-Output "$dest\Orazo.exe"

