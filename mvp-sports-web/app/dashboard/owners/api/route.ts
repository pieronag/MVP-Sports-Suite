import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth as getAdminAuth, adminDb } from '@/services/server/firebase-admin';
import { isSuperAdminCaller } from '@/services/server/server-auth';
import { passwordIssue } from '@/utils/password';
import { allowRequest } from '@/services/server/rateLimit';

// Alta, cambio de contraseña y baja de dueños (solo superadmin).
// La cuenta de acceso y su documento en users se crean y borran juntos en el servidor.
const text = (v: unknown, max = 160) => String(v ?? '').trim().slice(0, max);

const AUTH_ERRORS: Record<string, string> = {
  'auth/email-already-exists': 'Ya existe una cuenta con ese email.',
  'auth/invalid-email': 'El email no es válido.',
  'auth/user-not-found': 'La cuenta ya no existe.',
  'auth/invalid-password': 'La contraseña no cumple los requisitos.',
};

export async function POST(request: Request) {
  try {
    const caller = await isSuperAdminCaller(request);
    if (!caller) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
    if (!(await allowRequest(`owners_api_${caller.uid}`, 30, 60_000))) return NextResponse.json({ error: 'Demasiadas solicitudes. Intenta en un minuto.' }, { status: 429 });

    const body = await request.json().catch(() => ({}));
    const { action, password, uid } = body || {};
    if ((action === 'create' || action === 'updatePassword') && passwordIssue(String(password || ''))) {
      return NextResponse.json({ error: passwordIssue(String(password || '')) }, { status: 400 });
    }

    if (action === 'create') {
      const email = text(body.email).toLowerCase();
      const displayName = text(body.displayName, 80);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || displayName.length < 3) return NextResponse.json({ error: 'Faltan el nombre o un email válido.' }, { status: 400 });
      // Solo se crean dueños: este endpoint no puede dar otros roles
      const user = await getAdminAuth().createUser({ email, password: String(password), displayName, emailVerified: true });
      try {
        await getAdminAuth().setCustomUserClaims(user.uid, { role: 'owner' });
        await adminDb().collection('users').doc(user.uid).set({
          uid: user.uid, email, displayName, role: 'owner', status: 'active',
          phone: text(body.phone, 30), companyName: text(body.companyName, 120), rut: text(body.rut, 20), billingAddress: text(body.billingAddress, 200),
          paymentHistory: [], createdAt: FieldValue.serverTimestamp(), createdBy: caller.uid,
        });
      } catch (e) {
        // Sin documento la cuenta quedaría a medias: se deshace
        await getAdminAuth().deleteUser(user.uid).catch(() => undefined);
        throw e;
      }
      return NextResponse.json({ success: true, uid: user.uid });
    }

    if (action === 'updatePassword') {
      if (!uid) return NextResponse.json({ error: 'Falta la cuenta.' }, { status: 400 });
      // Solo cuentas de dueño: un admin no puede cambiar la clave de un superadmin ni de otro personal
      const target = (await adminDb().collection('users').doc(String(uid)).get()).data();
      if (!target || String(target.role || '').toLowerCase() !== 'owner') {
        return NextResponse.json({ error: 'Solo se puede cambiar la contraseña de una cuenta de dueño.' }, { status: 409 });
      }
      await getAdminAuth().updateUser(String(uid), { password: String(password) });
      // Cierra las sesiones abiertas con la clave anterior
      await getAdminAuth().revokeRefreshTokens(String(uid));
      return NextResponse.json({ success: true });
    }

    if (action === 'delete') {
      if (!uid) return NextResponse.json({ error: 'Falta la cuenta.' }, { status: 400 });
      const id = String(uid);
      if (id === caller.uid) return NextResponse.json({ error: 'No puedes eliminar tu propia cuenta.' }, { status: 409 });
      const db = adminDb();
      const target = (await db.collection('users').doc(id).get()).data();
      if (!target || String(target.role || '').toLowerCase() !== 'owner') return NextResponse.json({ error: 'Esta cuenta no es de un dueño.' }, { status: 409 });
      // Con recintos a su nombre quedarían huérfanos: primero se reasignan o se eliminan los recintos
      const [byOwner, byOwners] = await Promise.all([
        db.collection('tenants').where('ownerId', '==', id).limit(1).get(),
        db.collection('tenants').where('ownerIds', 'array-contains', id).limit(1).get(),
      ]);
      if (!byOwner.empty || !byOwners.empty) {
        return NextResponse.json({ error: 'Este dueño tiene recintos a su nombre. Reasígnalos o elimínalos antes, o suspende al dueño.' }, { status: 409 });
      }
      // Todo o nada: se guarda una copia del documento, se borra, y si la cuenta de acceso no se puede
      // borrar se restaura el documento. Así no queda un dueño con ficha y sin acceso, ni al revés.
      const ref = db.collection('users').doc(id);
      const snapshot = await ref.get();
      const saved = snapshot.exists ? snapshot.data() : undefined;
      await ref.delete();
      try {
        await getAdminAuth().deleteUser(id);
      } catch (e: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
        if (e?.code !== 'auth/user-not-found') {
          if (saved) await ref.set(saved);
          throw e;
        }
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Acción no válida.' }, { status: 400 });
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code || '';
    console.error('API dueños:', code || error);
    return NextResponse.json({ error: AUTH_ERRORS[code] || 'No se pudo completar la acción.' }, { status: AUTH_ERRORS[code] ? 400 : 500 });
  }
}
