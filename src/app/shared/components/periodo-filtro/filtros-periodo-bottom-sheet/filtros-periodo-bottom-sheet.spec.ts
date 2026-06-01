import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FiltrosPeriodoBottomSheet } from './filtros-periodo-bottom-sheet';

describe('FiltrosPeriodoBottomSheet', () => {
  let component: FiltrosPeriodoBottomSheet;
  let fixture: ComponentFixture<FiltrosPeriodoBottomSheet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FiltrosPeriodoBottomSheet],
    }).compileComponents();

    fixture = TestBed.createComponent(FiltrosPeriodoBottomSheet);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
