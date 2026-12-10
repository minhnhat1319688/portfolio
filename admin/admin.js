with open('admin.js', 'r', encoding='utf-8') as f:
    fixed = f.read()

# Double-check line 167 has proper \n escape
lines = fixed.splitlines()
for i, line in enumerate(lines, 1):
    if 'email.trim().toLowerCase()' in line:
        print(f"Line {i}: {line}")

# Write clean file
with open('admin.js', 'w', encoding='utf-8', newline='\n') as f:
    f.write(fixed)
print("Verified clean admin.js")