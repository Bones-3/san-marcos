import Card from 'react-bootstrap/Card';
import { formatoFecha } from '../../util/formato';

/** Ficha con los datos del usuario (respuesta de /usuario/auth/me o de la lista de usuarios). */
export default function DatosUsuario({ usuario, titulo = 'Mis datos' }) {
  const filas = [
    ['Nombre', [usuario.nombre, usuario.apellidos ?? usuario.apellido].filter(Boolean).join(' ')],
    ['Correo', usuario.correo ?? usuario.correoUsuario],
    ['RUN', usuario.run],
    ['Fecha de nacimiento', usuario.fechaNacimiento ? formatoFecha(usuario.fechaNacimiento) : null],
    ['Teléfono', usuario.telefonoUsuario],
    ['Dirección', [usuario.direccion, usuario.comuna, usuario.region].filter(Boolean).join(', ')],
  ].filter(([, valor]) => valor);

  return (
    <Card className="shadow-sm h-100">
      <Card.Body>
        <h2 className="h5 mb-3">{titulo}</h2>
        <dl className="mb-0">
          {filas.map(([etiqueta, valor]) => (
            <div key={etiqueta} className="mb-2">
              <dt className="small text-body-secondary">{etiqueta}</dt>
              <dd className="mb-0">{valor}</dd>
            </div>
          ))}
        </dl>
      </Card.Body>
    </Card>
  );
}
