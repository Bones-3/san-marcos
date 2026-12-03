import Alert from 'react-bootstrap/Alert';
import Button from 'react-bootstrap/Button';
import Spinner from 'react-bootstrap/Spinner';

/** Muestra un Spinner mientras carga o un Alert si hubo error; si no, no muestra nada. */
export default function EstadoCarga({ cargando, error, onReintentar, texto = 'Cargando...' }) {
  if (cargando) {
    return (
      <div className="d-flex justify-content-center align-items-center gap-2 py-5" role="status">
        <Spinner animation="border" size="sm" />
        <span>{texto}</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="danger" className="d-flex justify-content-between align-items-center gap-3">
        <span>{error}</span>
        {onReintentar && (
          <Button variant="outline-danger" size="sm" onClick={onReintentar}>
            Reintentar
          </Button>
        )}
      </Alert>
    );
  }

  return null;
}
