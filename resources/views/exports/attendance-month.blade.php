<table>
    <thead>
        <tr>
            <th rowspan="2"><b>Name</b></th>
            <th rowspan="2"><b>Department</b></th>
            @foreach ($days as $day)
                <th colspan="5" align="center"><b>{{ $day->format('D, M j') }}</b></th>
            @endforeach
            <th rowspan="2"><b>Days Present</b></th>
            <th rowspan="2"><b>Total Hours</b></th>
            <th rowspan="2"><b>Late (min)</b></th>
            <th rowspan="2"><b>Undertime (min)</b></th>
        </tr>
        <tr>
            @foreach ($days as $day)
                <th>Time In</th>
                <th>Time Out</th>
                <th>Hours</th>
                <th>Late</th>
                <th>Undertime</th>
            @endforeach
        </tr>
    </thead>
    <tbody>
        @foreach ($rows as $row)
            <tr>
                <td>{{ $row['employee']->name }}</td>
                <td>{{ $row['employee']->department }}</td>
                @foreach ($days as $day)
                    @php($cell = $row['cells'][$day->toDateString()] ?? null)
                    <td>{{ $cell['in'] ?? '-' }}</td>
                    <td>{{ $cell['out'] ?? '-' }}</td>
                    <td>{{ $cell ? round($cell['worked'] / 60, 2) : '-' }}</td>
                    <td>{{ $cell['late'] ?? '' }}</td>
                    <td>{{ $cell['undertime'] ?? '' }}</td>
                @endforeach
                <td>{{ $row['days_present'] }}</td>
                <td>{{ round($row['worked'] / 60, 2) }}</td>
                <td>{{ $row['late'] }}</td>
                <td>{{ $row['undertime'] }}</td>
            </tr>
        @endforeach
    </tbody>
</table>
