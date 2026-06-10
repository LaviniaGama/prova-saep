const express = require('express');
const router = express.Router();
const db = require('../db');

//listar o valor total por categpria do produto
router.get('/valor-total', (req, res) => {
    db.query('SELECT categoria, SUM(quantidade * valor_unitario) as valor_total FROM produtos GROUP BY categoria', (err, results) => {
        if (err) {
            return res.status(500).json({ error: 'Erro ao buscar valor total por categoria' });
        }
        res.json(results);
    });
});

//listar todos os produtos cadastrados
router.get('/listar', (req, res) => {
    db.query('SELECT * FROM produtos', (err, results) => {
if (err) {
    return res.status(500).json({ error: 'Erro ao buscar produtos' });
    }
    res.json(results);
    });
});

//cadastrar novos produtos
router.post('/cadastrar', (req, res) => {
    const { nome, quantidade, valor_unitario, categoria, unidade_medida } = req.body;
    if (!nome || quantidade == null || valor_unitario == null || unidade_medida == null || !categoria) {
            return res.status(400).json({ error: 'Payload inválido. Campos obrigatórios: nome, quantidade, valor_unitario, categoria, unidade_medida' });
        }
        db.query(
            'INSERT INTO produtos (nome, valor_unitario, quantidade, categoria, unidade_medida) VALUES (?, ?, ?, ?, ?)',
            [nome, valor_unitario, quantidade, categoria, unidade_medida],
            (err, results) => {
                if (err) {
                    return res.status(500).json({ error: 'Erro ao cadastrar produto' });
                }
                return res.status(201).json({ message: 'Produto cadastrado com sucesso', id: results.insertId });
            }
        );
});

//listar todas as saídas de produtos
router.get('/saidas', (req, res) => {
    db.query('SELECT * FROM movimentacoes WHERE tipo = "saida" ORDER BY data DESC', (err, results) => {
        if (err) {
            console.error(err); 
            return res.status(500).json({ error: 'Erro ao buscar saídas de produtos' });
        }
        res.json(results);
    });
});

//registrar entradas de prdutos
router.post('/entrada', (req, res) => {
    const { id_produto, quantidade } = req.body;
    if (!id_produto || quantidade == null) {
        return res.status(400).json({ error: 'Deu erro' });
    }
    db.query(
        'UPDATE produtos SET quantidade = quantidade + ? WHERE id_produto = ?',
        [quantidade, id_produto],
        (err, results) => {
            if (err) {
                return res.status(500).json({ error: 'Erro ao registrar entrada de produto' });
            }
            if (results.affectedRows === 0) {
                return res.status(404).json({ error: 'Produto não encontrado' });
            }
            return res.status(200).json({ message: 'Entrada de produto registrada com sucesso' });
        }
    );
});

//listar movimentações de entrada e saída no período informado
router.get('/movimentacoes', (req, res) => {
    const { data_inicial, data_final } = req.query;
    if (!data_inicial || !data_final) {
        return res.status(400).json({ error: 'Por favor, informe a data_inicial e data_final na URL.' });
    }
    const querySQL = `
    SELECT 
    p.nome AS nome_do_produto,
    p.unidade_medida,
    SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade ELSE 0 END) AS total_de_entradas,
    SUM(CASE WHEN m.tipo = 'saida' THEN m.quantidade ELSE 0 END) AS total_de_saidas,
    SUM(CASE WHEN m.tipo = 'saida' THEN m.quantidade ELSE 0 END) AS saida_no_periodo,
    SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade * p.valor_unitario ELSE 0 END) AS valor_total_financeiro_das_entradas,
    SUM(CASE WHEN m.tipo = 'saida' THEN m.quantidade * p.valor_unitario ELSE 0 END) AS valor_financeiro_das_saidas
    FROM produtos p
    INNER JOIN movimentacoes m ON p.id_produto = m.produtos_id_produto
    WHERE m.data BETWEEN ? AND ?
    GROUP BY p.id_produto, p.nome, p.unidade_medida
    `;
    db.query(querySQL, [data_inicial, data_final], (err, results) => {
        if (err) {
            console.error('Erro no SQL:', err); 
            return res.status(500).json({ error: 'Erro ao buscar movimentações no período' });
        }
        res.json(results);
    });
});

//listar produtos com maior volume de saída
router.get('/maiores-saidas', (req, res) => {
    const { data_inicial, data_final } = req.query; 
    if (!data_inicial || !data_final) {
        return res.status(400).json({ error: 'Por favor, informe data_inicial e data_final na URL.' });
    }
    const querySQL = `
    SELECT 
    p.nome AS nome_do_produto,                       
    SUM(m.quantidade) AS quantidade_total_de_saidas,            
    SUM(m.quantidade * p.valor_unitario) AS valor_total_financeiro_das_saidas   
    FROM produtos p
    INNER JOIN movimentacoes m ON p.id_produto = m.produtos_id_produto
    WHERE m.tipo = 'saida' AND m.data BETWEEN ? AND ? 
    GROUP BY p.id_produto, p.nome
    ORDER BY quantidade_total_de_saidas DESC;
    `;
    db.query(querySQL, [data_inicial, data_final], (err, results) => {
        if (err) {
            console.error("Erro no banco", err);
            return res.status(500).json({ error: 'Erro ao buscar produtos com maiores saídas' });
        }
        res.json(results); 
    });
});

//identificar os produtos que tenham atingido os limites mínimos
router.get('/limites', (req, res) => {
    db.query('SELECT id_produto, nome, quantidade, valor_unitario, categoria, (quantidade / 100) * 100 AS percentual FROM produtos WHERE quantidade <= 0 OR quantidade >= 100',
        (err, results) => 
     {
    if (err) {
    return res.status(500).json({ error: 'Erro ao buscar produtos com limites atingidos' });
    }
    res.json(results);
});
});

module.exports = router;