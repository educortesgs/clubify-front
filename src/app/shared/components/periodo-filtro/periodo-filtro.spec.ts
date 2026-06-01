import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PeriodoFiltro } from './periodo-filtro';

describe('PeriodoFiltro', () => {
  let component: PeriodoFiltro;
  let fixture: ComponentFixture<PeriodoFiltro>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PeriodoFiltro],
    }).compileComponents();

    fixture = TestBed.createComponent(PeriodoFiltro);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
