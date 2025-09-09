#!/bin/bash

OUTPUT_FILE="project_dump.txt"

echo "PROJECT DUMP" > "$OUTPUT_FILE"
echo "============" >> "$OUTPUT_FILE"

find . -type f | while read file; do
    echo "" >> "$OUTPUT_FILE"
    echo "FILE: $file" >> "$OUTPUT_FILE"
    echo "-------------------" >> "$OUTPUT_FILE"
    cat "$file" >> "$OUTPUT_FILE" 2>/dev/null || echo "[CANNOT READ FILE]" >> "$OUTPUT_FILE"
    echo "" >> "$OUTPUT_FILE"
done

echo "Готово: $OUTPUT_FILE"

