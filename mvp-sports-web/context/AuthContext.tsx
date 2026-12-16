"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { normalizeRole } from "@/utils/roles";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, type DocumentData } from "firebase/firestore";
import { ensurePlayerDoc } from "@/services/client/accountService";
import { auth, db } from "@/services/client/firebase";

export type UserRole = "superadmin" | "admin" | "owner" | "manager" | "staff" | "player" | null;

interface AuthContextType {
  user: User | null;
  role: UserRole;
  loading: boolean;
  logout: () => Promise<void>;
  firestoreUser: DocumentData | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
  loading: true,
  logout: async () => { },
  firestoreUser: null,
});

export const useAuth = () => useContext(AuthContext);

import { usePathname } from "next/navigation";

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);
  const [firestoreUser, setFirestoreUser] = useState<DocumentData | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    // Si estamos en la landing page principal y no en otra ruta, retrasamos la inicialización
    // de Firebase para no bloquear el hilo principal y mejorar el LCP/PageSpeed.
    if (pathname === "/") {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        // Sincronizar cookie para el Middleware de Next.js
        document.cookie = "auth_session=true; path=/; max-age=31536000; SameSite=Lax";

        try {
          const userDoc = await getDoc(doc(db, "users", currentUser.uid));
          let foundRole: UserRole = null;
          let foundUser: DocumentData | null = null;
          if (userDoc.exists()) {
            foundRole = userDoc.data().role as UserRole;
            foundUser = userDoc.data();
          } else {
            // Sin documento: primer ingreso con Google (incluido el regreso de una redirección)
            foundUser = await ensurePlayerDoc(currentUser);
            foundRole = (foundUser?.role || "player") as UserRole;
          }
          // Un solo criterio de roles (utils/roles): 'staff' es personal de recinto, sin rol es jugador
          foundRole = normalizeRole(foundRole) as UserRole;
          setRole(foundRole);
          setFirestoreUser(foundUser);
        } catch (error: unknown) {
          console.error("Error buscando rol:", error);
          // Sin poder leer el rol se usa el de menor privilegio (jugador); las reglas igual protegen los datos
          setRole("player");
          setFirestoreUser(null);
        }
      } else {
        // Limpiar cookie y rol al cerrar sesión
        document.cookie = "auth_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
        setRole(null);
        setFirestoreUser(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, [pathname]);

  // Función comodín para hacer logout y limpiar todo
  const logout = async () => {
    try {
      await auth.signOut();
      // AuthStateChanged se disparará y limpiará la cookie
    } catch (error) {
      console.error("Error al cerrar sesión", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, logout, firestoreUser }}>
      {children}
    </AuthContext.Provider>
  );
};
