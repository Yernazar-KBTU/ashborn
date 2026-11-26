# Removes a bright green (#00FF00) background from a PNG and saves it with transparency.
# Usage (from the project folder):
#   godot --headless --path . --script tools/chroma_key.gd -- art/knight.png [art/out.png]
# Without an output path the input file is overwritten.
extends SceneTree


func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args.is_empty():
		printerr("usage: -- <input.png> [output.png]")
		quit(1)
		return
	var in_path: String = args[0]
	var out_path: String = args[1] if args.size() > 1 else in_path
	var img := Image.load_from_file(ProjectSettings.globalize_path("res://" + in_path) if not in_path.begins_with("/") else in_path)
	if img == null or img.is_empty():
		printerr("cannot read ", in_path)
		quit(1)
		return
	img.convert(Image.FORMAT_RGBA8)
	var removed := 0
	for y in img.get_height():
		for x in img.get_width():
			var c: Color = img.get_pixel(x, y)
			# how much greener than red/blue the pixel is
			var green_bias: float = c.g - maxf(c.r, c.b)
			if green_bias > 0.25:
				img.set_pixel(x, y, Color(0, 0, 0, 0))
				removed += 1
			elif green_bias > 0.08:
				# soft edge: fade out and remove green spill
				var a: float = clampf(1.0 - (green_bias - 0.08) / 0.17, 0.0, 1.0)
				img.set_pixel(x, y, Color(c.r, maxf(c.r, c.b), c.b, a))
	var save_path: String = ProjectSettings.globalize_path("res://" + out_path) if not out_path.begins_with("/") else out_path
	var err := img.save_png(save_path)
	print("removed %d px, saved %s (err %d)" % [removed, save_path, err])
	quit(0 if err == OK else 1)
