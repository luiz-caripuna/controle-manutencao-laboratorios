INSERT INTO laboratorios (nome, bloco, responsavel) VALUES
  ('Lab. Redes e Infraestrutura', 'Bloco B - Sala 201', 'Carlos Eduardo Mendes'),
  ('Lab. Desenvolvimento I', 'Bloco A - Sala 104', 'Fernanda Oliveira Lima'),
  ('Lab. Hardware e Eletrônica', 'Bloco C - Sala 108', 'Roberto Silva Almeida'),
  ('Lab. Ciência de Dados', 'Bloco A - Sala 206', 'Mariana Costa Ribeiro'),
  ('Auditório e Multimídia', 'Bloco Central - Térreo', 'Paulo Henrique Souza');

INSERT INTO equipamentos (nome, patrimonio, laboratorio_id, fabricante, status, proxima_revisao, custo_manutencao, observacoes) VALUES
  ('Switch Gerenciável 24 Portas PoE', 'PAT-2026-001', 1, 'Cisco', 'Operacional', '2026-12-15', 320.00, 'Firmware atualizado e portas testadas.'),
  ('Roteador Core Gigabit Dual WAN', 'PAT-2026-002', 1, 'MikroTik', 'Em Manutenção', '2026-11-30', 480.50, 'Substituição de fonte redundante em andamento.'),
  ('Servidor Rack Dell PowerEdge R450', 'PAT-2026-003', 1, 'Dell Technologies', 'Operacional', '2027-01-20', 850.00, 'Limpeza preventiva e troca de pasta térmica concluídas.'),
  ('Estação de Trabalho OptiPlex 7010 (Bancada 01)', 'PAT-2026-004', 2, 'Dell Technologies', 'Operacional', '2027-02-10', 150.00, 'Memória RAM expandida para 32GB.'),
  ('Estação de Trabalho OptiPlex 7010 (Bancada 07)', 'PAT-2026-005', 2, 'Dell Technologies', 'Com Defeito', '2026-11-29', 620.00, 'Falha intermitente no SSD NVMe; aguardando peça.'),
  ('Monitor Profissional 27" IPS QHD', 'PAT-2026-006', 2, 'LG Electronics', 'Operacional', '2027-03-05', 90.00, 'Calibração de cores verificada.'),
  ('Osciloscópio Digital 100MHz 4 Canais', 'PAT-2026-007', 3, 'Tektronix', 'Em Manutenção', '2026-12-05', 740.00, 'Enviado para calibração anual de pontas de prova.'),
  ('Fonte de Bancada Assimétrica 30V/5A', 'PAT-2026-008', 3, 'Minipa', 'Operacional', '2027-01-18', 110.00, 'Saídas reguladas dentro da tolerância.'),
  ('Estação de Solda SMD Digital', 'PAT-2026-009', 3, 'Hikari', 'Com Defeito', '2026-12-01', 260.00, 'Resistência do soprador térmico sem aquecimento.'),
  ('Servidor GPU para Treinamento ML', 'PAT-2026-010', 4, 'Supermicro', 'Operacional', '2027-01-25', 1120.00, 'Sistema de refrigeração revisado.'),
  ('Nobreak Senoidal 3000VA Online', 'PAT-2026-011', 4, 'APC Schneider', 'Em Manutenção', '2026-12-02', 950.00, 'Troca do banco de baterias seladas programada.'),
  ('Projetor Laser Full HD 5000 Lumens', 'PAT-2026-012', 5, 'Epson', 'Operacional', '2027-02-28', 210.00, 'Filtro óptico limpo e lâmpada com 82% de vida útil.');
