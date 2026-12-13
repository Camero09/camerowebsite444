const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Ingresa tu correo electrónico.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Ingresa un correo electrónico válido.';
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  return null;
}

export function normalizeUsername(raw: string): string {
  return raw.replace(/^@/, '').trim().toLowerCase();
}

export function validateUsername(raw: string): string | null {
  const clean = normalizeUsername(raw);
  if (!clean) return 'Ingresa un nombre de usuario.';
  if (!/^[a-z0-9_]{3,24}$/.test(clean)) {
    return 'El usuario debe tener entre 3 y 24 caracteres (solo letras minúsculas, números o _).';
  }
  return null;
}

export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'El nombre es obligatorio.';
  if (trimmed.length > 80) return 'El nombre no puede superar los 80 caracteres.';
  return null;
}

export function validateBio(bio: string): string | null {
  if (bio.length > 160) return 'La biografía no puede superar los 160 caracteres.';
  return null;
}

export function validatePostContent(content: string): string | null {
  const trimmed = content.trim();
  if (!trimmed) return 'Escribe una descripción para tu publicación.';
  if (trimmed.length > 500) return 'La descripción no puede superar los 500 caracteres.';
  return null;
}

export function validateComment(content: string): string | null {
  const trimmed = content.trim();
  if (!trimmed) return 'Escribe un comentario antes de enviarlo.';
  if (trimmed.length > 300) return 'El comentario no puede superar los 300 caracteres.';
  return null;
}

export function validateImageFile(file: File, maxMb = 10): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Formato no permitido. Usa una imagen JPG, PNG o WebP.';
  }
  if (file.size > maxMb * 1024 * 1024) {
    return `La imagen supera el límite de ${maxMb} MB.`;
  }
  return null;
}

export function formatRelativeTimeEs(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return 'Ahora mismo';
  if (diffMin < 60) return `Hace ${diffMin} min`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `Hace ${diffDays} d`;

  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
