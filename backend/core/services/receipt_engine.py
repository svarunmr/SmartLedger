def validate_uploaded_image(uploaded_file):
    if not uploaded_file:
        return "Image file is required."

    if uploaded_file.content_type not in [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
    ]:
        return "Unsupported image type. Upload JPG, PNG, or WEBP."

    if uploaded_file.size > 5 * 1024 * 1024:
        return "Image file exceeds 5MB limit."

    return None
