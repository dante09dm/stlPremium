import { FolderOpenOutlined } from '@ant-design/icons';
import importCatalog from '@/helpers/importCatalog';
import { displayActionMessage } from '@/helpers/utils';
import { addProductSuccess } from '@/redux/actions/productActions';
import React, { useRef, useState } from 'react';
import { useDispatch } from 'react-redux';

const ImportCatalogButton = () => {
  const inputRef = useRef(null);
  const [progress, setProgress] = useState('');
  const dispatch = useDispatch();

  const onSelect = async (e) => {
    const files = Array.from(e.target.files);
    e.target.value = '';
    if (!files.length) return;
    try {
      setProgress('Leyendo carpeta…');
      const { added, skipped } = await importCatalog(files, (n, total, name) => {
        setProgress(`Subiendo ${n}/${total}: ${name}`);
      });
      added.forEach((product) => dispatch(addProductSuccess(product)));
      displayActionMessage(
        `${added.length} productos importados${skipped ? `, ${skipped} ya existían` : ''}`,
        'success'
      );
    } catch (error) {
      displayActionMessage(`No se pudo importar: ${error.message}`, 'error');
    } finally {
      setProgress('');
    }
  };

  return (
    <>
      <input
        hidden
        multiple
        onChange={onSelect}
        ref={inputRef}
        type="file"
        webkitdirectory=""
      />
      <button
        className="button button-small button-muted"
        disabled={Boolean(progress)}
        onClick={() => inputRef.current.click()}
        style={{ marginRight: '1rem' }}
        type="button"
      >
        <FolderOpenOutlined />
        &nbsp;
        {progress || 'Importar catálogo'}
      </button>
    </>
  );
};

export default ImportCatalogButton;
