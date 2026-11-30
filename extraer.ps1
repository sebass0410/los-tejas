$ids = 'yFPJjRwMRqg', 'u5BkOtaS0Fs', 'j-BLPZPl9fM', 'L39gV8wl6sA', 'Ugg3f4N2j1k', 'Phwc0XSxvAk'
foreach ($id in $ids) {
    $json = Invoke-RestMethod ('https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=' + $id + '&format=json')
    Write-Output "$id | $($json.title)"
}
