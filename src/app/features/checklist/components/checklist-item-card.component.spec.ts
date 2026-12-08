import { TestBed } from '@angular/core/testing';
import { ChecklistItemCardComponent } from './checklist-item-card.component';
import { ItemAfericaoLaboratorio, ItemAvaliacaoState } from '../checklist.models';

describe('ChecklistItemCardComponent (RNF-03)', () => {
  const itemAvaliavel: ItemAfericaoLaboratorio = {
    idEquipamento: 10,
    numeroPatrimonio: 'PAT-010',
    tagInterna: null,
    categoria: 'Desktop',
    fabricanteModelo: 'Dell OptiPlex',
    statusOperacional: 'OPERACIONAL',
    avaliavel: true,
    motivoBloqueio: null,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChecklistItemCardComponent],
    }).compileComponents();
  });

  it('deve concluir avaliação de item em exatamente 1 interação/toque sem abrir modais (RNF-03)', async () => {
    const fixture = TestBed.createComponent(ChecklistItemCardComponent);
    fixture.componentRef.setInput('item', itemAvaliavel);
    fixture.componentRef.setInput('avaliacao', null);

    const emitted: ItemAvaliacaoState[] = [];
    fixture.componentInstance.avaliacaoChange.subscribe((val) => emitted.push(val));

    await fixture.whenStable();

    const btnOperacional = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.trim() === 'Operacional');

    // Interação única: 1 toque/clique direto
    btnOperacional?.click();

    expect(emitted).toEqual([
      {
        idEquipamento: 10,
        statusAvaliado: 'OPERACIONAL',
        observacaoTecnica: '',
      },
    ]);
  });

  it('deve permitir marcar COM_DEFEITO e preencher observação em no máximo 2 interações (RNF-03)', async () => {
    const fixture = TestBed.createComponent(ChecklistItemCardComponent);
    fixture.componentRef.setInput('item', itemAvaliavel);
    fixture.componentRef.setInput('avaliacao', null);

    const emitted: ItemAvaliacaoState[] = [];
    fixture.componentInstance.avaliacaoChange.subscribe((val) => {
      emitted.push(val);
      fixture.componentRef.setInput('avaliacao', val);
    });

    await fixture.whenStable();

    // Interação 1: clicar diretamente em "Com Defeito"
    const btnDefeito = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.trim() === 'Com Defeito');
    btnDefeito?.click();
    await fixture.whenStable();

    // Campo de observação técnica fica imediatamente disponível (sem clique extra para abrir)
    const obsInput = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="text"]',
    ) as HTMLInputElement | null;
    expect(obsInput).not.toBeNull();

    // Interação 2: digitar observação técnica
    if (obsInput) {
      obsInput.value = 'Fonte não liga';
      obsInput.dispatchEvent(new Event('input'));
    }

    expect(emitted.at(-1)).toEqual({
      idEquipamento: 10,
      statusAvaliado: 'COM_DEFEITO',
      observacaoTecnica: 'Fonte não liga',
    });
  });

  it('não deve renderizar botões de avaliação quando o equipamento estiver bloqueado (EM_MANUTENCAO)', async () => {
    const fixture = TestBed.createComponent(ChecklistItemCardComponent);
    fixture.componentRef.setInput('item', {
      ...itemAvaliavel,
      statusOperacional: 'EM_MANUTENCAO',
      avaliavel: false,
      motivoBloqueio: 'Equipamento em manutenção técnica (somente leitura durante vistoria)',
    });

    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('button')).toHaveLength(0);
    expect(el.textContent).toContain(
      'Equipamento em manutenção técnica (somente leitura durante vistoria)',
    );
  });
});
